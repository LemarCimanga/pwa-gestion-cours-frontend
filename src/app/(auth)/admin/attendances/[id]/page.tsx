"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import {
  fetchAdminAttendances,
  fetchAdminStudents,
  markAttendance,
  type AdminAttendanceSession,
  type Inscription,
  type MarkAttendanceInput,
} from "@/lib/api/admin";
import { ATTENDANCE_LABELS, ATTENDANCE_STATUS } from "@/lib/constants";

type AttendanceStatut = MarkAttendanceInput["presences"][number]["statut"];

interface AttendanceDetailRow {
  inscriptionId: string;
  studentLabel: string;
  matricule: string;
  statut: AttendanceStatut;
  motif: string;
}

function formatStudentLabel(s: Inscription): string {
  const e = s.etudiant;
  if (!e) return s.id;
  return (
    [e.nom, e.postNom, e.prenom].filter(Boolean).join(" ").trim() || s.id
  );
}

function getSessionTitle(session: AdminAttendanceSession | null): string {
  if (!session) return "Detail de la seance";
  const label = session.theme || session.sujet || "Seance";
  const rawDate = session.dateSeance ?? session.date ?? "";
  return rawDate ? `${label} (${rawDate.slice(0, 10)})` : label;
}

export default function AdminAttendanceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [session, setSession] = useState<AdminAttendanceSession | null>(null);
  const [rows, setRows] = useState<AttendanceDetailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [sessions, students] = await Promise.all([
        fetchAdminAttendances().catch(() => [] as AdminAttendanceSession[]),
        fetchAdminStudents().catch(() => [] as Inscription[]),
      ]);

      const foundSession = sessions.find((s) => s.id === id) ?? null;
      setSession(foundSession);

      setRows((prev) => {
        const prevMap = new Map(prev.map((r) => [r.inscriptionId, r]));
        return students.map((st) => {
          const existing = prevMap.get(st.id);
          return {
            inscriptionId: st.id,
            studentLabel: formatStudentLabel(st),
            matricule: st.etudiant?.matricule ?? "-",
            statut: existing?.statut ?? "PRESENT",
            motif: existing?.motif ?? "",
          };
        });
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger les donnees de presence.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const updateRow = (
    index: number,
    patch: Partial<Pick<AttendanceDetailRow, "inscriptionId" | "statut" | "motif">>,
  ) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  };

  const addManualRow = () => {
    setRows((prev) => [
      ...prev,
      {
        inscriptionId: "",
        studentLabel: `Inscription #${prev.length + 1}`,
        matricule: "-",
        statut: "PRESENT",
        motif: "",
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) {
      toast.error("Identifiant de seance introuvable.");
      return;
    }

    const presences: MarkAttendanceInput["presences"] = rows
      .filter((r) => r.inscriptionId.trim() !== "")
      .map((r) => ({
        inscriptionId: r.inscriptionId.trim(),
        statut: r.statut,
        motif: r.motif.trim() || undefined,
      }));

    if (presences.length === 0) {
      toast.error("Ajoutez au moins une inscription avant d'enregistrer.");
      return;
    }

    setSaving(true);
    try {
      await markAttendance(id, { presences });
      toast.success(`Appel enregistre (${presences.length} etudiant(s)).`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de l'enregistrement de l'appel.",
      );
    } finally {
      setSaving(false);
    }
  };

  const statusKeys = Object.keys(ATTENDANCE_STATUS) as AttendanceStatut[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <PageHeader
          title={getSessionTitle(session)}
          description={
            session?.cours
              ? `${session.cours.titre} (${session.cours.code})`
              : `Seance ID : ${id}`
          }
        />

        <Link href="/admin/attendances">
          <Button type="button" variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-md border border-border bg-surface p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">
              Feuille d&apos;appel detaillee
            </h2>
            <Badge variant="default">{rows.length} ligne(s)</Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={addManualRow}
          >
            <Plus className="h-4 w-4" />
            Ajouter ligne
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted">Chargement...</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted">
            Aucune inscription chargee. Cliquez sur &laquo; Ajouter ligne
            &raquo; pour saisir un identifiant d&apos;inscription.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Etudiant / Inscription ID</TableHead>
                <TableHead>Matricule</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Motif (optionnel)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, idx) => (
                <TableRow key={`${row.inscriptionId || "row"}-${idx}`}>
                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {row.studentLabel}
                    </div>
                    <Input
                      type="text"
                      value={row.inscriptionId}
                      onChange={(e) =>
                        updateRow(idx, { inscriptionId: e.target.value })
                      }
                      placeholder="inscriptionId"
                      className="mt-1 h-8 text-xs"
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted">
                    {row.matricule}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={row.statut}
                      onChange={(e) =>
                        updateRow(idx, {
                          statut: e.target.value as AttendanceStatut,
                        })
                      }
                      className="w-40"
                    >
                      {statusKeys.map((st) => (
                        <option key={st} value={st}>
                          {ATTENDANCE_LABELS[st]}
                        </option>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="text"
                      value={row.motif}
                      onChange={(e) => updateRow(idx, { motif: e.target.value })}
                      placeholder="Justification / retard..."
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving && (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            )}
            Enregistrer l&apos;appel
          </Button>
        </div>
      </form>
    </div>
  );
}