"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarCheck, RefreshCw, WifiOff } from "lucide-react";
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
import { ATTENDANCE_LABELS, ATTENDANCE_STATUS } from "@/lib/constants";

type AttendanceStatut = keyof typeof ATTENDANCE_STATUS;

interface StudentAttendanceRecord {
  id: string;
  seanceId?: string;
  dateSeance?: string;
  date?: string;
  theme?: string | null;
  sujet?: string | null;
  coursTitre?: string;
  coursCode?: string;
  statut?: string | null;
  motif?: string | null;
}

const CACHE_KEY = "pwa_gestion_cours_student_attendances_v1";

function normalizeAttendances(raw: unknown): StudentAttendanceRecord[] {
  if (Array.isArray(raw)) return raw as StudentAttendanceRecord[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as StudentAttendanceRecord[];
    if (Array.isArray(obj.attendances))
      return obj.attendances as StudentAttendanceRecord[];
    if (Array.isArray(obj.records))
      return obj.records as StudentAttendanceRecord[];
  }
  return [];
}

function readCachedAttendances(): StudentAttendanceRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StudentAttendanceRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCachedAttendances(items: StudentAttendanceRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function resolveStatusBadgeVariant(
  statut?: string | null,
): "success" | "warning" | "danger" | "info" | "default" {
  switch (statut) {
    case "PRESENT":
      return "success";
    case "LATE":
      return "warning";
    case "ABSENT":
      return "danger";
    case "JUSTIFIED":
      return "info";
    default:
      return "default";
  }
}

function formatStatusLabel(statut?: string | null): string {
  if (!statut) return "Non renseigne";
  if (statut in ATTENDANCE_LABELS) {
    return ATTENDANCE_LABELS[statut as AttendanceStatut];
  }
  return statut;
}

function formatSessionDate(item: StudentAttendanceRecord): string {
  const rawDate = item.dateSeance ?? item.date ?? "";
  if (!rawDate) return "-";
  return rawDate.slice(0, 10);
}

export default function StudentAttendancesPage() {
  const [records, setRecords] = useState<StudentAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const loadAttendances = useCallback(async () => {
    setLoading(true);
    const offlineNow =
      typeof navigator !== "undefined" ? !navigator.onLine : false;
    setIsOffline(offlineNow);

    if (!offlineNow) {
      await flushOfflineQueue().catch(() => undefined);
    }

    try {
      const raw = await apiFetch<unknown>("/student/attendances", {
        method: "GET",
      });
      const normalized = normalizeAttendances(raw);
      setRecords(normalized);
      writeCachedAttendances(normalized);
      setIsOffline(false);
    } catch (err) {
      const cached = readCachedAttendances();
      if (cached.length > 0) {
        setRecords(cached);
      }
      if (offlineNow) {
        setIsOffline(true);
      } else {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Impossible de charger vos presences pour le moment.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cached = readCachedAttendances();
    if (cached.length > 0) {
      setRecords(cached);
    }
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    void loadAttendances();

    const handleStatus = () => {
      const offline =
        typeof navigator !== "undefined" ? !navigator.onLine : false;
      setIsOffline(offline);
      if (!offline) {
        void loadAttendances();
      }
    };

    window.addEventListener("online", handleStatus);
    window.addEventListener("offline", handleStatus);
    return () => {
      window.removeEventListener("online", handleStatus);
      window.removeEventListener("offline", handleStatus);
    };
  }, [loadAttendances]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Mes presences"
          description="Suivez l'historique de vos seances, statuts d'appel et justifications."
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
            onClick={() => void loadAttendances()}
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
        {loading && records.length === 0 ? (
          <p className="text-sm text-muted">Chargement des presences...</p>
        ) : records.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="Aucune presence enregistree"
            description="Aucune seance avec appel n'est encore disponible pour votre compte."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Seance / Theme</TableHead>
                <TableHead>Cours</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Motif</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((item, idx) => (
                <TableRow key={item.id || `${idx}`}>
                  <TableCell className="font-mono text-xs text-muted">
                    {formatSessionDate(item)}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {item.theme || item.sujet || "Seance de cours"}
                  </TableCell>
                  <TableCell className="text-xs text-muted">
                    {item.coursTitre ?? item.coursCode ?? "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={resolveStatusBadgeVariant(item.statut)}>
                      {formatStatusLabel(item.statut)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted">
                    {item.motif || "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}