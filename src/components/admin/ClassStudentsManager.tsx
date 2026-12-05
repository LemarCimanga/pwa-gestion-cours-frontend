"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  CheckCircle2,
  KeyRound,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  approveStudent,
  deleteAdminStudent,
  rejectStudent,
  resetStudentPassword,
  toggleStudentActive,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

interface ClassStudentsManagerProps {
  classeId: string;
  initialStudents: Inscription[];
}

export function ClassStudentsManager({
  classeId,
  initialStudents,
}: ClassStudentsManagerProps) {
  const router = useRouter();
  const [students, setStudents] = useState<Inscription[]>(initialStudents);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function handleStatusChange(
    id: string,
    nextStatut: "VALIDEE" | "REJETEE",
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
      startTransition(() => router.refresh());
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la mise a jour.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(s: Inscription, fullName: string) {
    const upper = (s.statut ?? "").trim().toUpperCase();
    const currentlyBlocked = upper === "BLOQUEE" || upper === "DISABLED";
    const nextStatut = currentlyBlocked ? "VALIDEE" : "BLOQUEE";
    setBusyId(s.id);
    try {
      await toggleStudentActive(s.id, nextStatut);
      setStudents((prev) =>
        prev.map((item) =>
          item.id === s.id ? { ...item, statut: nextStatut } : item,
        ),
      );
      toast.success(
        currentlyBlocked
          ? `Etudiant ${fullName} debloque et valide.`
          : `Etudiant ${fullName} bloque.`,
      );
      startTransition(() => router.refresh());
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Impossible de modifier l'etat de cet etudiant.",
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
        err instanceof Error
          ? err.message
          : "Erreur lors de la reinitialisation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deletingStudent || loadingDelete) return;
    setLoadingDelete(true);
    try {
      await deleteAdminStudent(deletingStudent.id);
      setStudents((prev) => prev.filter((s) => s.id !== deletingStudent.id));
      toast.success(`Etudiant ${deletingStudent.name} supprime.`);
      setDeletingStudent(null);
      startTransition(() => router.refresh());
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la suppression de l'etudiant.",
      );
    } finally {
      setLoadingDelete(false);
    }
  }

  if (students.length === 0) {
    return (
      <EmptyState
        title="Aucun etudiant dans cette classe"
        description={`Aucun etudiant n'est inscrit dans cette classe (ID: ${classeId}).`}
      />
    );
  }

  return (
    <div className="space-y-4">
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
              const isBusy = busyId === s.id || isPending;
              const upper = (s.statut ?? "").trim().toUpperCase();
              const isBlocked = upper === "BLOQUEE" || upper === "DISABLED";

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
                      <p className="text-xs text-muted">{s.etudiant.email}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge statut={s.statut ?? undefined} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(
                            s.id,
                            "VALIDEE",
                            () => approveStudent(s.id),
                            `${fullName} valide.`,
                          )
                        }
                        title="Valider"
                        className="btn btn-ghost p-1.5 text-success hover:bg-success/10 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(
                            s.id,
                            "REJETEE",
                            () => rejectStudent(s.id),
                            `${fullName} rejete.`,
                          )
                        }
                        title="Rejeter"
                        className="btn btn-ghost p-1.5 text-danger hover:bg-danger/10 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(s, fullName)}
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
                        disabled={isBusy}
                        onClick={() => handleResetPassword(s.id, fullName)}
                        title="Reinitialiser mot de passe"
                        className="btn btn-ghost p-1.5 text-muted hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setDeletingStudent({ id: s.id, name: fullName })
                        }
                        title="Supprimer"
                        className="btn btn-ghost p-1.5 text-danger hover:bg-danger/10 disabled:opacity-50"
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

      <ConfirmDialog
        open={!!deletingStudent}
        onClose={() => {
          if (!loadingDelete) setDeletingStudent(null);
        }}
        onConfirm={confirmDelete}
        loading={loadingDelete}
        title="Supprimer cet etudiant ?"
        description={`L'etudiant "${deletingStudent?.name}" sera retire de cette classe.`}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}