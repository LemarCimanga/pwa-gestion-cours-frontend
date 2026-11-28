"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Clock, RefreshCw, WifiOff } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, apiFetch } from "@/lib/api/client";
import { flushOfflineQueue } from "@/lib/offline/syncQueue";

interface StudentGradeItem {
  id: string;
  evaluationId?: string;
  titre?: string;
  evaluationTitre?: string;
  coursTitre?: string;
  coursCode?: string;
  valeur?: number | null;
  bareme?: number | null;
  maxPoints?: number | null;
  commentaire?: string | null;
  expiresAt?: string | null;
  publishedAt?: string | null;
}

const CACHE_KEY = "pwa_gestion_cours_student_grades_v1";

function normalizeGrades(raw: unknown): StudentGradeItem[] {
  if (Array.isArray(raw)) return raw as StudentGradeItem[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as StudentGradeItem[];
    if (Array.isArray(obj.grades)) return obj.grades as StudentGradeItem[];
  }
  return [];
}

function readCachedGrades(): StudentGradeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StudentGradeItem[]) : [];
  } catch {
    return [];
  }
}

function writeCachedGrades(items: StudentGradeItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function formatExpiration(expiresAt?: string | null): string {
  if (!expiresAt) return "Visibilite limitee (24h max)";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "Visibilite limitee";
  return `Expire le ${date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default function StudentGradesPage() {
  const [grades, setGrades] = useState<StudentGradeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const loadGrades = useCallback(async () => {
    setLoading(true);
    const offlineNow =
      typeof navigator !== "undefined" ? !navigator.onLine : false;
    setIsOffline(offlineNow);

    if (!offlineNow) {
      await flushOfflineQueue().catch(() => undefined);
    }

    try {
      const raw = await apiFetch<unknown>("/student/grades", {
        method: "GET",
      });
      const normalized = normalizeGrades(raw);
      setGrades(normalized);
      writeCachedGrades(normalized);
      setIsOffline(false);
    } catch (err) {
      const cached = readCachedGrades();
      if (cached.length > 0) {
        setGrades(cached);
      }
      if (offlineNow) {
        setIsOffline(true);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Impossible de charger vos cotes pour le moment.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cached = readCachedGrades();
    if (cached.length > 0) {
      setGrades(cached);
    }
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    void loadGrades();

    const handleStatus = () => {
      const offline =
        typeof navigator !== "undefined" ? !navigator.onLine : false;
      setIsOffline(offline);
      if (!offline) {
        void loadGrades();
      }
    };

    window.addEventListener("online", handleStatus);
    window.addEventListener("offline", handleStatus);
    return () => {
      window.removeEventListener("online", handleStatus);
      window.removeEventListener("offline", handleStatus);
    };
  }, [loadGrades]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Mes cotes"
          description="Consultez vos cotes publiees (visibilite temporaire jusqu'a 24h)."
        />

        <div className="flex items-center gap-2">
          {isOffline && (
            <Badge variant="warning">
              <WifiOff className="mr-1 h-3.5 w-3.5" />
              Hors ligne (cache)
            </Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void loadGrades()}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Actualiser
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-border bg-surface p-5">
        {loading && grades.length === 0 ? (
          <p className="text-sm text-muted">Chargement des cotes...</p>
        ) : grades.length === 0 ? (
          <EmptyState
            icon={Award}
            title="Aucune cote visible"
            description="Aucune evaluation publiee ou active n'est disponible pour le moment."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Evaluation</TableHead>
                <TableHead>Cours</TableHead>
                <TableHead>Cote</TableHead>
                <TableHead>Observation</TableHead>
                <TableHead>Visibilite</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grades.map((item, idx) => {
                const max = item.bareme ?? item.maxPoints ?? 20;
                const scoreLabel =
                  item.valeur !== null && item.valeur !== undefined
                    ? `${item.valeur} / ${max}`
                    : "Non publiee";

                return (
                  <TableRow key={item.id || `${idx}`}>
                    <TableCell className="font-medium text-foreground">
                      {item.evaluationTitre ?? item.titre ?? "Evaluation"}
                    </TableCell>
                    <TableCell className="text-xs text-muted">
                      {item.coursTitre ?? item.coursCode ?? "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="primary">{scoreLabel}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted">
                      {item.commentaire || "-"}
                    </TableCell>
                    <TableCell className="text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatExpiration(item.expiresAt)}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}