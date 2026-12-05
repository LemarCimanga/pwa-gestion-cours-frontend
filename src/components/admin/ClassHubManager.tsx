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
import { ConflictError } from "@/lib/api/client";
import {
  approveStudent,
  createAdminCourse,
  createAdminSchedule,
  deleteAdminSchedule,
  deleteAdminStudent,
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

  const [titre, setTitre] = useState("");
  const [code, setCode] = useState("");
  const [volumeHoraire, setVolumeHoraire] = useState("30");
  const [description, setDescription] = useState("");
  const [creatingCourse, setCreatingCourse] = useState(false);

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

  const [deletingStudent, setDeletingStudent] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [loadingDeleteStudent, setLoadingDeleteStudent] = useState(false);

  function refreshView() {
    startTransition(() => {
      router.refresh();
    });
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!titre.trim() || !code.trim()) {
      toast.error("Le titre et le code du cours sont obligatoires.");
      return;
    }
    const vol = Number(volumeHoraire);
    if (!Number.isFinite(vol) || vol <= 0) {
      toast.error("Le volume horaire doit etre superieur a 0.");
      return;
    }

    setCreatingCourse(true);
    try {
      const created = await createAdminCourse({
        titre: titre.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim() || undefined,
        volumeHoraire: vol,
        classeId,
      });
      const enriched: AdminCourse = {
        ...created,
        classe: created.classe ?? { id: classeId, nom: "" },
        isActive: created.isActive ?? true,
      };
      setCourses((prev) => [enriched, ...prev]);
      if (!coursId) setCoursId(enriched.id);
      setTitre("");
      setCode("");
      setDescription("");
      setVolumeHoraire("30");
      toast.success("Cours ajoute a la classe.");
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
    const nextActive = course.isActive === false ? true : false;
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

  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!coursId) {
      toast.error("Selectionnez un cours de cette classe.");
      return;
    }
    if (!salleId) {
      toast.error("Selectionnez une salle pour ce cours.");
      return;
    }
    if (!heureDebut || !heureFin || heureDebut >= heureFin) {
      toast.error("L'heure de fin doit etre superieure a l'heure de debut.");
      return;
    }

    const dayNum = Number(jourSemaine);
    const hasConflict = schedules.some(
      (h) =>
        h.jourSemaine === dayNum &&
        heureDebut < h.heureFin &&
        heureFin > h.heureDebut,
    );
    if (hasConflict) {
      toast.error("Conflit d'horaire : une seance existe deja sur ce creneau.");
      return;
    }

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
            "Conflit d'horaire detecte par le serveur.",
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

  async function handleStudentStatus(
    id: string,
    nextStatut: "APPROVED" | "REJECTED",
    action: () => Promise<void>,
    label: string,
  ) {
    setBusyId(id);
    try {
      await action();
      setStudents((prev) =>
        prev.map((s) => (s.id === id ? { ...s, statut: nextStatut } : s)),
      );
      toast.success(label);
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la mise a jour.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleStudent(s: Inscription, fullName: string) {
    const isDisabled = (s.statut ?? "").toUpperCase() === "DISABLED";
    const nextDisabled = !isDisabled;
    setBusyId(s.id);
    try {
      await toggleStudentActive(s.id, !nextDisabled);
      setStudents((prev) =>
        prev.map((item) =>
          item.id === s.id
            ? { ...item, statut: nextDisabled ? "DISABLED" : "APPROVED" }
            : item,
        ),
      );
      toast.success(
        nextDisabled
          ? `Etudiant ${fullName} desactive.`
          : `Etudiant ${fullName} reactive.`,
      );
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors du changement d'etat.",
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

  async function confirmDeleteStudent() {
    if (!deletingStudent || loadingDeleteStudent) return;
    setLoadingDeleteStudent(true);
    try {
      await deleteAdminStudent(deletingStudent.id);
      setStudents((prev) => prev.filter((s) => s.id !== deletingStudent.id));
      toast.success(`Etudiant ${deletingStudent.name} supprime.`);
      setDeletingStudent(null);
      refreshView();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la suppression.",
      );
    } finally {
      setLoadingDeleteStudent(false);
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

      {activeTab === "COURS" && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCourse}
            className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (ex: INF301)"
              className="input"
              required
            />
            <input
              type="text"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Titre du cours"
              className="input lg:col-span-2"
              required
            />
            <input
              type="number"
              min={1}
              value={volumeHoraire}
              onChange={(e) => setVolumeHoraire(e.target.value)}
              placeholder="Volume horaire (h)"
              className="input"
              required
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
                const isActive = c.isActive !== false;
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
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-zinc-500/15 text-zinc-400"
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
                        {c.volumeHoraire ? `${c.volumeHoraire}h` : "Volume n/a"}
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
              <option value="">Selectionner une salle</option>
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
                          className="btn btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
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
                    const isDisabled =
                      (s.statut ?? "").toUpperCase() === "DISABLED";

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
                                handleStudentStatus(
                                  s.id,
                                  "APPROVED",
                                  () => approveStudent(s.id),
                                  `${fullName} approuve.`,
                                )
                              }
                              title="Approuver"
                              className="btn btn-ghost p-1.5 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() =>
                                handleStudentStatus(
                                  s.id,
                                  "REJECTED",
                                  () => rejectStudent(s.id),
                                  `${fullName} rejete.`,
                                )
                              }
                              title="Rejeter"
                              className="btn btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                            >
                              <X className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => handleToggleStudent(s, fullName)}
                              title={isDisabled ? "Reactiver" : "Desactiver"}
                              className="btn btn-ghost p-1.5 text-amber-400 hover:bg-amber-500/10 disabled:opacity-50"
                            >
                              {isDisabled ? (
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

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() =>
                                setDeletingStudent({ id: s.id, name: fullName })
                              }
                              title="Supprimer"
                              className="btn btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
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

          <ConfirmDialog
            open={!!deletingStudent}
            onClose={() => {
              if (!loadingDeleteStudent) setDeletingStudent(null);
            }}
            onConfirm={confirmDeleteStudent}
            loading={loadingDeleteStudent}
            title="Supprimer cet etudiant ?"
            description={`L'etudiant "${deletingStudent?.name}" sera retire de cette classe.`}
            confirmLabel="Supprimer"
            variant="danger"
          />
        </div>
      )}
    </div>
  );
}