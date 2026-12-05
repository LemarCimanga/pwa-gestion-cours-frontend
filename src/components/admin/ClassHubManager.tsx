"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  KeyRound,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ApiError, ConflictError } from "@/lib/api/client";
import {
  approveStudent,
  createAdminCourse,
  createAdminSchedule,
  deleteAdminSchedule,
  rejectStudent,
  resetStudentPassword,
  toggleAdminCourse,
  toggleStudentActive,
  type AdminCourse,
  type AdminRoom,
  type AdminSchedule,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES, WEEKDAYS } from "@/lib/constants";

type ActiveTab = "COURS" | "HORAIRES" | "ETUDIANTS";

interface ClassHubManagerProps {
  classeId: string;
  initialCourses: AdminCourse[];
  initialSchedules: AdminSchedule[];
  initialStudents: Inscription[];
  rooms: AdminRoom[];
}

export function ClassHubManager({
  classeId,
  initialCourses,
  initialSchedules,
  initialStudents,
  rooms,
}: ClassHubManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("COURS");
  const [courses, setCourses] = useState<AdminCourse[]>(initialCourses);
  const [schedules, setSchedules] = useState<AdminSchedule[]>(initialSchedules);
  const [students, setStudents] = useState<Inscription[]>(initialStudents);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // --- Cours (titre min 3, code min 2, volumeHoraire defaut 0) ---
  const [titre, setTitre] = useState("");
  const [code, setCode] = useState("");
  const [volumeHoraire, setVolumeHoraire] = useState("0");
  const [description, setDescription] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);

  // --- Horaires (salleId obligatoire, conflit 409) ---
  const [coursId, setCoursId] = useState(initialCourses[0]?.id ?? "");
  const [salleId, setSalleId] = useState(rooms[0]?.id ?? "");
  const [jourSemaine, setJourSemaine] = useState("1");
  const [heureDebut, setHeureDebut] = useState("08:00");
  const [heureFin, setHeureFin] = useState("10:00");
  const [creatingSchedule, setCreatingSchedule] = useState(false);
  const [deletingScheduleId, setDeletingScheduleId] = useState<string | null>(
    null,
  );
  const [loadingDeleteSchedule, setLoadingDeleteSchedule] = useState(false);

  function refreshView() {
    startTransition(() => {
      router.refresh();
    });
  }

  // ==================== COURS ====================
  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitre = titre.trim();
    const cleanCode = code.trim().toUpperCase();

    if (cleanTitre.length < 3) {
      toast.error("Le titre du cours doit contenir au moins 3 caracteres.");
      return;
    }
    if (cleanCode.length < 2) {
      toast.error("Le code du cours doit contenir au moins 2 caracteres.");
      return;
    }
    const vol = Number(volumeHoraire);
    if (!Number.isFinite(vol) || vol < 0) {
      toast.error("Le volume horaire doit etre superieur ou egal a 0.");
      return;
    }

    setCreatingCourse(true);
    try {
      const created = await createAdminCourse({
        titre: cleanTitre,
        code: cleanCode,
        description: description.trim() || undefined,
        volumeHoraire: vol,
        classeId,
      });
      const enriched: AdminCourse = {
        ...created,
        classeId: created.classeId ?? classeId,
        classe: created.classe ?? { id: classeId, nom: "" },
        isActive: created.isActive ?? false,
      };
      setCourses((prev) => [enriched, ...prev]);
      if (!coursId) setCoursId(enriched.id);
      setTitre("");
      setCode("");
      setDescription("");
      setVolumeHoraire("0");
      toast.success(
        "Cours ajoute a la classe (inactif par defaut jusqu'a activation).",
      );
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la creation du cours.",
      );
    } finally {
      setCreatingCourse(false);
    }
  }

  async function handleToggleCourse(course: AdminCourse) {
    const nextActive = course.isActive === true ? false : true;
    setBusyId(course.id);
    try {
      await toggleAdminCourse(course.id, nextActive);
      setCourses((prev) =>
        prev.map((c) =>
          c.id === course.id ? { ...c, isActive: nextActive } : c,
        ),
      );
      toast.success(nextActive ? "Cours active." : "Cours desactive.");
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la mise a jour du cours.",
      );
    } finally {
      setBusyId(null);
    }
  }

  // ==================== HORAIRES ====================
  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!coursId) {
      toast.error("Selectionnez un cours de cette classe.");
      return;
    }
    if (!salleId) {
      toast.error("La salle est obligatoire pour planifier un horaire.");
      return;
    }
    if (!heureDebut || !heureFin || heureDebut >= heureFin) {
      toast.error("L'heure de fin doit etre superieure a l'heure de debut.");
      return;
    }

    const dayNum = Number(jourSemaine);
    setCreatingSchedule(true);
    try {
      const targetCourse = courses.find((c) => c.id === coursId);
      const targetRoom = rooms.find((r) => r.id === salleId);
      const created = await createAdminSchedule({
        coursId,
        salleId,
        jourSemaine: dayNum,
        heureDebut,
        heureFin,
      });
      const enriched: AdminSchedule = {
        ...created,
        cours: created.cours ?? {
          id: coursId,
          titre: targetCourse?.titre ?? "Cours",
          code: targetCourse?.code ?? "",
          classeId,
          classe: { id: classeId, nom: "" },
        },
        salle: created.salle ?? {
          id: salleId,
          nom: targetRoom?.nom ?? "Salle",
        },
      };
      setSchedules((prev) => [...prev, enriched]);
      toast.success("Horaire ajoute a la classe.");
      refreshView();
    } catch (err) {
      if (err instanceof ConflictError) {
        const payload = err.payload as { error?: string; message?: string } | null;
        toast.error(
          payload?.error ??
            payload?.message ??
            "Conflit d'horaire detecte. La salle ou le cours est deja occupe sur ce creneau.",
          { duration: 6000 },
        );
      } else if (err instanceof ApiError && err.status === 409) {
        toast.error(
          "Conflit d'horaire detecte. La salle ou le cours est deja occupe sur ce creneau.",
          { duration: 6000 },
        );
      } else {
        toast.error(
          err instanceof Error
            ? err.message
            : "Erreur lors de l'ajout de l'horaire.",
        );
      }
    } finally {
      setCreatingSchedule(false);
    }
  }

  async function confirmDeleteSchedule() {
    if (!deletingScheduleId || loadingDeleteSchedule) return;
    setLoadingDeleteSchedule(true);
    try {
      await deleteAdminSchedule(deletingScheduleId);
      setSchedules((prev) => prev.filter((h) => h.id !== deletingScheduleId));
      toast.success("Horaire supprime.");
      setDeletingScheduleId(null);
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de l'horaire.",
      );
    } finally {
      setLoadingDeleteSchedule(false);
    }
  }

  // ==================== ETUDIANTS (EN_ATTENTE, VALIDEE, REJETEE, BLOQUEE) ====================
  async function handleValidateStudent(id: string, fullName: string) {
    setBusyId(id);
    try {
      await approveStudent(id);
      setStudents((prev) =>
        prev.map((s) => (s.id === id ? { ...s, statut: "VALIDEE" } : s)),
      );
      toast.success(`Inscription de ${fullName} validee.`);
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la validation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectStudent(id: string, fullName: string) {
    setBusyId(id);
    try {
      await rejectStudent(id);
      setStudents((prev) =>
        prev.map((s) => (s.id === id ? { ...s, statut: "REJETEE" } : s)),
      );
      toast.success(`Inscription de ${fullName} rejetee.`);
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors du rejet.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleBlockedStudent(s: Inscription, fullName: string) {
    const upper = (s.statut ?? "").trim().toUpperCase();
    const isBlocked = upper === "BLOQUEE" || upper === "DISABLED";
    const nextStatut = isBlocked ? "VALIDEE" : "BLOQUEE";
    setBusyId(s.id);
    try {
      await toggleStudentActive(s.id, nextStatut);
      setStudents((prev) =>
        prev.map((item) =>
          item.id === s.id ? { ...item, statut: nextStatut } : item,
        ),
      );
      toast.success(
        isBlocked
          ? `Etudiant ${fullName} debloque et valide.`
          : `Etudiant ${fullName} bloque.`,
      );
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors du changement de statut.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetPassword(id: string, fullName: string) {
    setBusyId(id);
    try {
      await resetStudentPassword(id);
      toast.success(`Mot de passe reinitialise pour ${fullName}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur de reinitialisation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("COURS")}
          className={`btn inline-flex items-center gap-2 px-4 py-2 text-sm font-medium ${
            activeTab === "COURS"
              ? "btn-primary"
              : "btn-ghost text-muted hover:text-foreground"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Cours ({courses.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("HORAIRES")}
          className={`btn inline-flex items-center gap-2 px-4 py-2 text-sm font-medium ${
            activeTab === "HORAIRES"
              ? "btn-primary"
              : "btn-ghost text-muted hover:text-foreground"
          }`}
        >
          <CalendarClock className="h-4 w-4" />
          Horaires ({schedules.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ETUDIANTS")}
          className={`btn inline-flex items-center gap-2 px-4 py-2 text-sm font-medium ${
            activeTab === "ETUDIANTS"
              ? "btn-primary"
              : "btn-ghost text-muted hover:text-foreground"
          }`}
        >
          <Users className="h-4 w-4" />
          Etudiants ({students.length})
        </button>
      </div>

      {/* ==================== COURS ==================== */}
      {activeTab === "COURS" && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCourse}
            className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              minLength={2}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (min 2 car.)"
              className="input"
              required
            />
            <input
              type="text"
              minLength={3}
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Titre du cours (min 3 car.)"
              className="input lg:col-span-2"
              required
            />
            <input
              type="number"
              min={0}
              value={volumeHoraire}
              onChange={(e) => setVolumeHoraire(e.target.value)}
              placeholder="Volume horaire (0 par defaut)"
              className="input"
            />
            <button
              type="submit"
              disabled={creatingCourse}
              className="btn btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creatingCourse ? "Ajout..." : "Ajouter cours"}
            </button>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optionnelle)"
              className="input sm:col-span-2 lg:col-span-5"
            />
          </form>

          {courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Aucun cours"
              description="Ajoutez un cours pour cette classe ci-dessus."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => {
                const isActive = c.isActive === true;
                const rowBusy = busyId === c.id || isPending;

                return (
                  <div
                    key={c.id}
                    className="card flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-muted">
                          {c.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            isActive
                              ? "bg-success/15 text-success"
                              : "bg-surface-hover text-muted"
                          }`}
                        >
                          {isActive ? "Actif" : "Inactif"}
                        </span>
                      </div>
                      <p className="mt-2 font-semibold text-foreground">
                        {c.titre}
                      </p>
                      {c.description && (
                        <p className="mt-1 text-xs text-muted">
                          {c.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                      <span>
                        {typeof c.volumeHoraire === "number"
                          ? `${c.volumeHoraire}h`
                          : "0h"}
                      </span>
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => handleToggleCourse(c)}
                        className="btn btn-ghost px-2 py-1 text-xs font-medium text-foreground hover:bg-surface-hover disabled:opacity-50"
                      >
                        {isActive ? "Desactiver" : "Activer"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== HORAIRES ==================== */}
      {activeTab === "HORAIRES" && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateSchedule}
            className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <select
              value={coursId}
              onChange={(e) => setCoursId(e.target.value)}
              className="input lg:col-span-2"
              aria-label="Cours"
              required
            >
              <option value="">Selectionner un cours</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.titre}
                </option>
              ))}
            </select>

            <select
              value={salleId}
              onChange={(e) => setSalleId(e.target.value)}
              className="input lg:col-span-1"
              aria-label="Salle"
              required
            >
              <option value="">Salle (obligatoire)</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nom}
                  {r.capacite ? ` (${r.capacite})` : ""}
                </option>
              ))}
            </select>

            <select
              value={jourSemaine}
              onChange={(e) => setJourSemaine(e.target.value)}
              className="input"
              aria-label="Jour de la semaine"
            >
              {WEEKDAYS.map((d) => (
                <option key={d.value} value={String(d.value)}>
                  {d.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <input
                type="time"
                value={heureDebut}
                onChange={(e) => setHeureDebut(e.target.value)}
                className="input w-full"
                required
              />
              <input
                type="time"
                value={heureFin}
                onChange={(e) => setHeureFin(e.target.value)}
                className="input w-full"
                required
              />
            </div>

            <button
              type="submit"
              disabled={creatingSchedule || courses.length === 0}
              className="btn btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creatingSchedule ? "Ajout..." : "Ajouter horaire"}
            </button>
          </form>

          {schedules.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Aucun horaire"
              description="Ajoutez une seance pour cette classe ci-dessus."
            />
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3">Jour</th>
                    <th className="px-4 py-3">Horaire</th>
                    <th className="px-4 py-3">Cours</th>
                    <th className="px-4 py-3">Salle</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {schedules.map((h) => (
                    <tr key={h.id} className="hover:bg-surface-hover/50">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {WEEKDAYS.find((d) => d.value === h.jourSemaine)
                          ?.label ?? `Jour ${h.jourSemaine}`}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted">
                        {h.heureDebut} - {h.heureFin}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {h.cours?.titre ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {h.salle?.nom ?? "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === h.id || isPending}
                          onClick={() => setDeletingScheduleId(h.id)}
                          title="Supprimer l'horaire"
                          className="btn btn-ghost p-1.5 text-danger hover:bg-danger/10 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <ConfirmDialog
            open={!!deletingScheduleId}
            onClose={() => {
              if (!loadingDeleteSchedule) setDeletingScheduleId(null);
            }}
            onConfirm={confirmDeleteSchedule}
            loading={loadingDeleteSchedule}
            title="Supprimer cet horaire ?"
            description="Cette seance sera retiree de l'emploi du temps de la classe."
            confirmLabel="Supprimer"
            variant="danger"
          />
        </div>
      )}

      {/* ==================== ETUDIANTS ==================== */}
      {activeTab === "ETUDIANTS" && (
        <div className="space-y-4">
          {students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Aucun etudiant"
              description="Aucun etudiant n'est inscrit dans cette classe."
            />
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3">Matricule</th>
                    <th className="px-4 py-3">Etudiant</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {students.map((s) => {
                    const fullName =
                      [s.etudiant?.nom, s.etudiant?.postNom, s.etudiant?.prenom]
                        .filter(Boolean)
                        .join(" ") || "Sans nom";
                    const rowBusy = busyId === s.id || isPending;
                    const normalizedStatut = (s.statut ?? "")
                      .trim()
                      .toUpperCase();
                    const isBlocked =
                      normalizedStatut === "BLOQUEE" ||
                      normalizedStatut === "DISABLED";

                    return (
                      <tr key={s.id} className="hover:bg-surface-hover/50">
                        <td className="px-4 py-3 font-mono text-xs text-muted">
                          {s.etudiant?.matricule ?? "-"}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`${ROUTES.ADMIN.STUDENTS}/${s.id}`}
                            className="font-medium text-foreground hover:text-primary"
                          >
                            {fullName}
                          </Link>
                          {s.etudiant?.email && (
                            <p className="text-xs text-muted">
                              {s.etudiant.email}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge statut={s.statut ?? undefined} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() =>
                                handleValidateStudent(s.id, fullName)
                              }
                              title="Valider (VALIDEE)"
                              className="btn btn-ghost p-1.5 text-success hover:bg-success/10 disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => handleRejectStudent(s.id, fullName)}
                              title="Rejeter (REJETEE)"
                              className="btn btn-ghost p-1.5 text-danger hover:bg-danger/10 disabled:opacity-50"
                            >
                              <X className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() =>
                                handleToggleBlockedStudent(s, fullName)
                              }
                              title={isBlocked ? "Debloquer" : "Bloquer"}
                              className="btn btn-ghost p-1.5 text-warning hover:bg-warning/10 disabled:opacity-50"
                            >
                              {isBlocked ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <Ban className="h-4 w-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() =>
                                handleResetPassword(s.id, fullName)
                              }
                              title="Reinitialiser mot de passe"
                              className="btn btn-ghost p-1.5 text-muted hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}