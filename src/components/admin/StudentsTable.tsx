"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  School,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  approveStudent,
  deleteAdminStudent,
  rejectStudent,
  resetStudentPassword,
  toggleStudentActive,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

type StudentStatut = "PENDING" | "APPROVED" | "REJECTED" | "DISABLED";

const STATUT_ORDER: StudentStatut[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "DISABLED",
];

const STATUT_META: Record<
  StudentStatut,
  {
    label: string;
    emptyText: string;
    badgeClass: string;
    Icon: typeof Clock;
  }
> = {
  PENDING: {
    label: "En attente",
    emptyText: "Aucun etudiant en attente dans cette classe.",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    Icon: Clock,
  },
  APPROVED: {
    label: "Approuves",
    emptyText: "Aucun etudiant approuve dans cette classe.",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejetes",
    emptyText: "Aucun etudiant rejete dans cette classe.",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    Icon: XCircle,
  },
  DISABLED: {
    label: "Desactives",
    emptyText: "Aucun etudiant desactive dans cette classe.",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
    Icon: Ban,
  },
};

function normalizeStatut(statut?: string | null): StudentStatut {
  const upper = (statut ?? "PENDING").toUpperCase();
  if (upper === "APPROVED") return "APPROVED";
  if (upper === "REJECTED") return "REJECTED";
  if (upper === "DISABLED") return "DISABLED";
  return "PENDING";
}

interface ClassGroup {
  key: string;
  label: string;
  code: string | null;
  byStatut: Record<StudentStatut, Inscription[]>;
  totalCount: number;
}

interface StudentsTableProps {
  students: Inscription[];
}

export function StudentsTable({ students }: StudentsTableProps) {
  const router = useRouter();
  const [items, setItems] = useState<Inscription[]>(students);
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState<string>("ALL");
  const [selectedClassKey, setSelectedClassKey] = useState<string>("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(students);
  }, [students]);

  const classOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string }>();
    for (const s of items) {
      const key = s.classe?.id ?? "__NO_CLASS__";
      const label = s.classe
        ? `${s.classe.nom} (${s.classe.code})`
        : "Sans classe";
      if (!map.has(key)) {
        map.set(key, { key, label });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "fr", { sensitivity: "base" }),
    );
  }, [items]);

  const groupedByClass = useMemo<ClassGroup[]>(() => {
    const q = search.trim().toLowerCase();

    const matching = items.filter((s) => {
      const classKey = s.classe?.id ?? "__NO_CLASS__";
      if (selectedClassKey !== "ALL" && classKey !== selectedClassKey) {
        return false;
      }

      if (!q) return true;

      const fullName = [
        s.etudiant?.nom,
        s.etudiant?.postNom,
        s.etudiant?.prenom,
        s.etudiant?.email,
        s.etudiant?.matricule,
        s.classe?.nom,
        s.classe?.code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return fullName.includes(q);
    });

    const groupsMap = new Map<string, ClassGroup>();

    for (const s of matching) {
      const key = s.classe?.id ?? "__NO_CLASS__";
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          key,
          label: s.classe ? s.classe.nom : "Sans classe",
          code: s.classe?.code ?? null,
          byStatut: {
            PENDING: [],
            APPROVED: [],
            REJECTED: [],
            DISABLED: [],
          },
          totalCount: 0,
        });
      }

      const group = groupsMap.get(key)!;
      const statut = normalizeStatut(s.statut);
      group.byStatut[statut].push(s);
      group.totalCount += 1;
    }

    return Array.from(groupsMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "fr", { sensitivity: "base" }),
    );
  }, [items, search, selectedClassKey]);

  function updateLocalStatut(id: string, nextStatut: StudentStatut) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, statut: nextStatut } : item,
      ),
    );
  }

  async function runStatutChange(
    id: string,
    nextStatut: StudentStatut,
    action: () => Promise<void>,
    successText: string,
  ) {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(id);
    try {
      await action();
      updateLocalStatut(id, nextStatut);
      setFeedback(successText);
      toast.success(successText);
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erreur lors de l'operation.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function runToggleActive(s: Inscription, fullName: string) {
    const currentlyDisabled = normalizeStatut(s.statut) === "DISABLED";
    const nextDisabled = !currentlyDisabled;
    const nextStatut: StudentStatut = nextDisabled ? "DISABLED" : "APPROVED";
    const msg = nextDisabled
      ? `Etudiant ${fullName} desactive.`
      : `Etudiant ${fullName} reactive.`;

    setFeedback(null);
    setErrorMsg(null);
    setBusyId(s.id);
    try {
      await toggleStudentActive(s.id, !nextDisabled);
      updateLocalStatut(s.id, nextStatut);
      setFeedback(msg);
      toast.success(msg);
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : "Erreur lors de la modification de l'etat.";
      setErrorMsg(errText);
      toast.error(errText);
    } finally {
      setBusyId(null);
    }
  }

  async function runPasswordReset(id: string, successText: string) {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(id);
    try {
      await resetStudentPassword(id);
      setFeedback(successText);
      toast.success(successText);
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erreur lors de l'operation.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteStudent() {
    if (!deletingStudent || loadingDelete) return;
    const target = deletingStudent;
    setLoadingDelete(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await deleteAdminStudent(target.id);
      setItems((prev) => prev.filter((item) => item.id !== target.id));
      const msg = `Etudiant ${target.name} supprime.`;
      setFeedback(msg);
      toast.success(msg);
      setDeletingStudent(null);
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de l'etudiant.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoadingDelete(false);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Aucun etudiant"
        description="Aucune inscription etudiante n'a ete trouvee."
      />
    );
  }

  const visibleStatuts: StudentStatut[] =
    filterStatut === "ALL"
      ? STATUT_ORDER
      : [normalizeStatut(filterStatut)];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, matricule, email ou classe..."
            className="input w-full pl-9"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedClassKey}
            onChange={(e) => setSelectedClassKey(e.target.value)}
            className="input sm:w-52"
            aria-label="Filtrer par classe"
          >
            <option value="ALL">Toutes les classes</option>
            {classOptions.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={filterStatut}
            onChange={(e) => setFilterStatut(e.target.value)}
            className="input sm:w-44"
            aria-label="Filtrer par statut"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="PENDING">En attente</option>
            <option value="APPROVED">Approuves</option>
            <option value="REJECTED">Rejetes</option>
            <option value="DISABLED">Desactives</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
          {errorMsg}
        </div>
      )}

      {groupedByClass.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun resultat"
          description="Aucun etudiant ne correspond aux filtres selectionnes."
        />
      ) : (
        <div className="space-y-6">
          {groupedByClass.map((group) => (
            <section key={group.key} className="card space-y-5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <School className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      {group.label}
                      {group.code ? (
                        <span className="ml-2 font-mono text-xs font-normal text-muted">
                          ({group.code})
                        </span>
                      ) : null}
                    </h2>
                    <p className="text-xs text-muted">
                      {group.totalCount} etudiant
                      {group.totalCount > 1 ? "s" : ""} au total
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-300">
                    En attente : {group.byStatut.PENDING.length}
                  </span>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
                    Approuves : {group.byStatut.APPROVED.length}
                  </span>
                  <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-rose-300">
                    Rejetes : {group.byStatut.REJECTED.length}
                  </span>
                  <span className="rounded-full border border-zinc-500/30 bg-zinc-500/10 px-2.5 py-0.5 text-zinc-300">
                    Desactives : {group.byStatut.DISABLED.length}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {visibleStatuts.map((statut) => {
                  const meta = STATUT_META[statut];
                  const StatusIcon = meta.Icon;
                  const list = group.byStatut[statut];

                  return (
                    <div
                      key={`${group.key}-${statut}`}
                      className="rounded-md border border-border/80 bg-surface/60"
                    >
                      <div className="flex items-center justify-between border-b border-border/70 px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <StatusIcon className="h-4 w-4 text-muted" />
                          <h3 className="text-sm font-medium text-foreground">
                            {meta.label}
                          </h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                          >
                            {list.length}
                          </span>
                        </div>
                      </div>

                      {list.length === 0 ? (
                        <p className="px-4 py-3 text-xs text-muted">
                          {meta.emptyText}
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="border-b border-border/60 text-xs uppercase text-muted">
                              <tr>
                                <th className="px-4 py-2.5">Matricule</th>
                                <th className="px-4 py-2.5">Etudiant</th>
                                <th className="px-4 py-2.5">Statut</th>
                                <th className="px-4 py-2.5 text-right">
                                  Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {list.map((s) => {
                                const fullName =
                                  [
                                    s.etudiant?.nom,
                                    s.etudiant?.postNom,
                                    s.etudiant?.prenom,
                                  ]
                                    .filter(Boolean)
                                    .join(" ") || "Sans nom";
                                const isRowBusy = busyId === s.id || isPending;
                                const currentStatut = normalizeStatut(s.statut);
                                const isDisabled =
                                  currentStatut === "DISABLED";

                                return (
                                  <tr
                                    key={s.id}
                                    className="hover:bg-surface-hover/50"
                                  >
                                    <td className="px-4 py-2.5 font-mono text-xs text-muted">
                                      {s.etudiant?.matricule ?? "-"}
                                    </td>
                                    <td className="px-4 py-2.5">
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
                                    <td className="px-4 py-2.5">
                                      <StatusBadge
                                        statut={s.statut ?? undefined}
                                      />
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <div className="flex items-center justify-end gap-1.5">
                                        {currentStatut !== "APPROVED" && (
                                          <button
                                            type="button"
                                            disabled={isRowBusy}
                                            onClick={() =>
                                              runStatutChange(
                                                s.id,
                                                "APPROVED",
                                                () => approveStudent(s.id),
                                                `Inscription de ${fullName} approuvee.`,
                                              )
                                            }
                                            title="Approuver"
                                            className="btn btn-ghost p-1.5 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
                                          >
                                            <Check className="h-4 w-4" />
                                          </button>
                                        )}

                                        {currentStatut !== "REJECTED" && (
                                          <button
                                            type="button"
                                            disabled={isRowBusy}
                                            onClick={() =>
                                              runStatutChange(
                                                s.id,
                                                "REJECTED",
                                                () => rejectStudent(s.id),
                                                `Inscription de ${fullName} rejetee.`,
                                              )
                                            }
                                            title="Rejeter"
                                            className="btn btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                                          >
                                            <X className="h-4 w-4" />
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          disabled={isRowBusy}
                                          onClick={() =>
                                            runToggleActive(s, fullName)
                                          }
                                          title={
                                            isDisabled
                                              ? "Reactiver"
                                              : "Desactiver"
                                          }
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
                                          disabled={isRowBusy}
                                          onClick={() =>
                                            runPasswordReset(
                                              s.id,
                                              `Mot de passe reinitialise pour ${fullName}.`,
                                            )
                                          }
                                          title="Reinitialiser mot de passe"
                                          className="btn btn-ghost p-1.5 text-muted hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
                                        >
                                          <KeyRound className="h-4 w-4" />
                                        </button>

                                        <button
                                          type="button"
                                          disabled={isRowBusy}
                                          onClick={() =>
                                            setDeletingStudent({
                                              id: s.id,
                                              name: fullName,
                                            })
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
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deletingStudent}
        onClose={() => {
          if (!loadingDelete) setDeletingStudent(null);
        }}
        onConfirm={confirmDeleteStudent}
        loading={loadingDelete}
        title="Supprimer cet etudiant ?"
        description={`L'etudiant "${deletingStudent?.name}" sera definitivement retire.`}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}