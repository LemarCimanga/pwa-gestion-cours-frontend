"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ClipboardCheck, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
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
  createAdminAttendance,
  downloadAdminAttendancePdf,
  markAdminAttendance,
  type AdminAttendanceSession,
  type AdminCourse,
  type Inscription,
} from "@/lib/api/admin";
import { ATTENDANCE_STATUS, ATTENDANCE_LABELS } from "@/lib/constants";

const sessionSchema = z.object({
  coursId: z.string().min(1, "Le cours est requis"),
  dateSeance: z.string().min(1, "La date est requise"),
  theme: z.string().optional(),
});

type SessionFormInput = z.infer<typeof sessionSchema>;

type AttendanceStatus = keyof typeof ATTENDANCE_STATUS;

interface AttendanceManagerProps {
  sessions: AdminAttendanceSession[];
  courses: AdminCourse[];
  students: Inscription[];
}

interface PresenceRow {
  inscriptionId: string;
  studentLabel: string;
  statut: AttendanceStatus;
}

function formatStudentLabel(s: Inscription): string {
  const e = s.etudiant;
  if (!e) return s.id;
  return (
    [e.nom, e.postNom, e.prenom].filter(Boolean).join(" ").trim() || s.id
  );
}

function getSessionDateLabel(s: AdminAttendanceSession): string {
  const rawDate = s.dateSeance ?? s.date ?? "";
  return rawDate ? rawDate.slice(0, 10) : "Date non definie";
}

function getSessionThemeLabel(s: AdminAttendanceSession): string {
  return s.theme || s.sujet || "Seance de cours";
}

export function AttendanceManager({
  sessions,
  courses,
  students,
}: AttendanceManagerProps) {
  const router = useRouter();
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    sessions[0]?.id ?? "",
  );
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [presenceRows, setPresenceRows] = useState<PresenceRow[]>(() =>
    students.map((s) => ({
      inscriptionId: s.id,
      studentLabel: formatStudentLabel(s),
      statut: "PRESENT",
    })),
  );

  useEffect(() => {
    setPresenceRows((prev) => {
      const prevMap = new Map(prev.map((r) => [r.inscriptionId, r.statut]));
      return students.map((s) => ({
        inscriptionId: s.id,
        studentLabel: formatStudentLabel(s),
        statut: prevMap.get(s.id) ?? "PRESENT",
      }));
    });
  }, [students]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SessionFormInput>({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      coursId: courses[0]?.id ?? "",
      dateSeance: new Date().toISOString().slice(0, 10),
      theme: "",
    },
  });

  const onCreateSession = async (data: SessionFormInput) => {
    setCreating(true);
    try {
      const created = await createAdminAttendance({
        coursId: data.coursId,
        dateSeance: data.dateSeance,
        date: data.dateSeance,
        theme: data.theme?.trim() || undefined,
        sujet: data.theme?.trim() || undefined,
      });
      toast.success("Seance creee avec succes.");
      reset({
        coursId: data.coursId,
        dateSeance: new Date().toISOString().slice(0, 10),
        theme: "",
      });
      setSelectedSessionId(created.id);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la creation de la seance.",
      );
    } finally {
      setCreating(false);
    }
  };

  const onSaveAttendance = async () => {
    if (!selectedSessionId) {
      toast.error("Selectionnez une seance avant d'enregistrer l'appel.");
      return;
    }

    const presences = presenceRows
      .filter((r) => r.inscriptionId.trim() !== "")
      .map((r) => ({
        inscriptionId: r.inscriptionId.trim(),
        statut: r.statut,
      }));

    if (presences.length === 0) {
      toast.error("Aucun etudiant a enregistrer.");
      return;
    }

    setSaving(true);
    try {
      await markAdminAttendance(selectedSessionId, { presences });
      toast.success(`Appel enregistre (${presences.length} etudiant(s)).`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de l'enregistrement.",
      );
    } finally {
      setSaving(false);
    }
  };

  const onDownloadPdf = async (sessionId: string) => {
    setDownloadingId(sessionId);
    try {
      const blob = await downloadAdminAttendancePdf(sessionId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `presences-${sessionId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF telecharge.");
    } catch {
      toast.error("Erreur lors du telechargement du PDF.");
    } finally {
      setDownloadingId(null);
    }
  };

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? null,
    [sessions, selectedSessionId],
  );

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onCreateSession)}
        className="rounded-md border border-border bg-surface p-5"
      >
        <h2 className="mb-4 text-base font-semibold text-foreground">
          Nouvelle seance
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="coursId">Cours</Label>
            <Select
              id="coursId"
              error={!!errors.coursId}
              {...register("coursId")}
            >
              <option value="" disabled>
                Selectionnez un cours
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titre} ({c.code})
                </option>
              ))}
            </Select>
            {errors.coursId && (
              <p className="text-xs text-danger">{errors.coursId.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dateSeance">Date</Label>
            <Input
              id="dateSeance"
              type="date"
              error={!!errors.dateSeance}
              {...register("dateSeance")}
            />
            {errors.dateSeance && (
              <p className="text-xs text-danger">{errors.dateSeance.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="theme">Theme / Sujet (optionnel)</Label>
            <Input
              id="theme"
              placeholder="Ex: Chapitre 2 - Bases de donnees"
              {...register("theme")}
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button type="submit" variant="primary" disabled={creating}>
            {creating && (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            )}
            Creer la seance
          </Button>
        </div>
      </form>

      {sessions.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Aucune seance"
          description="Commencez par creer une seance de cours."
        />
      ) : (
        <>
          <div className="rounded-md border border-border bg-surface p-5">
            <h2 className="mb-4 text-base font-semibold text-foreground">
              Seances enregistrees ({sessions.length})
            </h2>

            <div className="max-h-72 space-y-2 overflow-y-auto">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedSessionId(s.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedSessionId(s.id);
                    }
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border p-3 text-left text-sm transition-colors duration-fast ${
                    selectedSessionId === s.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-surface-hover"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {getSessionThemeLabel(s)} &mdash;{" "}
                      {getSessionDateLabel(s)}
                    </p>
                    <p className="text-xs text-muted">
                      Cours : {s.cours?.titre ?? s.coursId}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDownloadPdf(s.id);
                    }}
                    disabled={downloadingId === s.id}
                  >
                    {downloadingId === s.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    PDF
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {selectedSession && (
            <div className="rounded-md border border-border bg-surface p-5">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Feuille d&apos;appel
                  </h2>
                  <p className="text-xs text-muted">
                    {getSessionThemeLabel(selectedSession)} &mdash;{" "}
                    {getSessionDateLabel(selectedSession)}
                  </p>
                </div>
                <Badge variant="primary">
                  {presenceRows.length} etudiant(s)
                </Badge>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Etudiant</TableHead>
                    <TableHead>Matricule</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {presenceRows.map((row, idx) => {
                    const student = students.find(
                      (s) => s.id === row.inscriptionId,
                    );
                    return (
                      <TableRow key={row.inscriptionId || idx}>
                        <TableCell className="font-medium text-foreground">
                          {row.studentLabel}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted">
                          {student?.etudiant?.matricule ?? "-"}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={row.statut}
                            onChange={(e) =>
                              setPresenceRows((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        statut: e.target
                                          .value as AttendanceStatus,
                                      }
                                    : r,
                                ),
                              )
                            }
                            className="w-40"
                          >
                            {(
                              Object.keys(
                                ATTENDANCE_STATUS,
                              ) as AttendanceStatus[]
                            ).map((st) => (
                              <option key={st} value={st}>
                                {ATTENDANCE_LABELS[st]}
                              </option>
                            ))}
                          </Select>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <div className="mt-4 flex justify-end">
                <Button
                  type="button"
                  variant="primary"
                  onClick={onSaveAttendance}
                  disabled={saving}
                >
                  {saving && (
                    <Loader2
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin"
                    />
                  )}
                  Enregistrer l&apos;appel
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}