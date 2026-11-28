"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  Loader2,
  RefreshCw,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ApiError, apiFetch } from "@/lib/api/client";
import {
  flushOfflineQueue,
  getPendingMutationsCount,
} from "@/lib/offline/syncQueue";
import {
  getPushPermissionStatus,
  subscribeToPushNotifications,
  type PushPermissionStatus,
} from "@/lib/push/vapid";

interface StudentSummary {
  coursesCount: number;
  gradesCount: number;
  attendancesCount: number;
}

function extractCount(raw: unknown, keys: string[]): number {
  if (Array.isArray(raw)) return raw.length;
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) return (obj[key] as unknown[]).length;
      if (typeof obj[key] === "number") return obj[key] as number;
    }
  }
  return 0;
}

export default function StudentDashboardPage() {
  const [summary, setSummary] = useState<StudentSummary>({
    coursesCount: 0,
    gradesCount: 0,
    attendancesCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [pushStatus, setPushStatus] =
    useState<PushPermissionStatus>("unsupported");
  const [enablingPush, setEnablingPush] = useState(false);

  const refreshCounts = useCallback(async () => {
    setLoading(true);
    const offlineNow =
      typeof navigator !== "undefined" ? !navigator.onLine : false;
    setIsOffline(offlineNow);

    if (!offlineNow) {
      await flushOfflineQueue().catch(() => undefined);
    }
    setPendingCount(getPendingMutationsCount());

    try {
      const [coursesRes, gradesRes, attendancesRes] = await Promise.all([
        apiFetch<unknown>("/student/courses", { method: "GET" }).catch(
          () => [],
        ),
        apiFetch<unknown>("/student/grades", { method: "GET" }).catch(
          () => [],
        ),
        apiFetch<unknown>("/student/attendances", { method: "GET" }).catch(
          () => [],
        ),
      ]);

      setSummary({
        coursesCount: extractCount(coursesRes, ["courses", "data"]),
        gradesCount: extractCount(gradesRes, ["grades", "data"]),
        attendancesCount: extractCount(attendancesRes, [
          "attendances",
          "records",
          "data",
        ]),
      });
      setIsOffline(false);
    } catch (err) {
      if (!offlineNow) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Impossible de charger le resume etudiant.",
        );
      }
    } finally {
      setPendingCount(getPendingMutationsCount());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    setPendingCount(getPendingMutationsCount());
    setPushStatus(getPushPermissionStatus());
    void refreshCounts();

    const handleOnline = () => {
      setIsOffline(false);
      void refreshCounts();
    };
    const handleOffline = () => {
      setIsOffline(true);
      setPendingCount(getPendingMutationsCount());
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshCounts]);

  const handleEnablePush = async () => {
    setEnablingPush(true);
    try {
      const result = await subscribeToPushNotifications();
      setPushStatus(result.permission);
      if (result.permission === "granted") {
        toast.success(
          result.queuedOffline
            ? "Abonnement Push mis en file hors ligne."
            : "Notifications Push activees.",
        );
      } else if (result.permission === "denied") {
        toast.error("Notifications bloquees dans les parametres du navigateur.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Impossible d'activer les notifications Push.",
      );
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Espace Etudiant"
          description="Acces rapide a vos modules, cotes, presences et synchronisation."
        />

        <div className="flex flex-wrap items-center gap-2">
          {isOffline && (
            <Badge variant="warning">
              <WifiOff className="mr-1 h-3.5 w-3.5" />
              Hors ligne
            </Badge>
          )}
          {pendingCount > 0 && (
            <Badge variant="info">{pendingCount} en attente</Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void refreshCounts()}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Synchroniser
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => void handleEnablePush()}
            disabled={enablingPush || pushStatus === "unsupported"}
          >
            {enablingPush ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            {pushStatus === "granted" ? "Push actif" : "Activer Push"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/student/modules"
          className="rounded-md border border-border bg-surface p-5 transition-colors duration-fast hover:bg-surface-hover"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Modules</span>
            <BookOpen className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? "..." : summary.coursesCount}
          </div>
          <p className="mt-1 text-xs text-muted">
            Consulter les cours et supports
          </p>
        </Link>

        <Link
          href="/student/grades"
          className="rounded-md border border-border bg-surface p-5 transition-colors duration-fast hover:bg-surface-hover"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Cotes</span>
            <Award className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? "..." : summary.gradesCount}
          </div>
          <p className="mt-1 text-xs text-muted">
            Voir les evaluations publiees
          </p>
        </Link>

        <Link
          href="/student/attendances"
          className="rounded-md border border-border bg-surface p-5 transition-colors duration-fast hover:bg-surface-hover"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Presences</span>
            <CalendarCheck className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold text-foreground">
            {loading ? "..." : summary.attendancesCount}
          </div>
          <p className="mt-1 text-xs text-muted">
            Suivre l&apos;historique des appels
          </p>
        </Link>
      </div>
    </div>
  );
}