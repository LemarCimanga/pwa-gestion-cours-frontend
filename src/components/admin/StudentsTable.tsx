"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, KeyRound, Search, Users, X } from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  approveStudent,
  rejectStudent,
  resetStudentPassword,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

interface StudentsTableProps {
  students: Inscription[];
}

export function StudentsTable({ students }: StudentsTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filterStatut, setFilterStatut] = useState<string>("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = students.filter((s) => {
    const statut = (s.statut ?? "PENDING").toUpperCase();
    if (filterStatut !== "ALL" && statut !== filterStatut) {
      return false;
    }

    const q = search.trim().toLowerCase();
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

  async function runAction(
    id: string,
    action: () => Promise<void>,
    successText: string,
  ) {
    setFeedback(null);
    setErrorMsg(null);
    setBusyId(id);
    try {
      await action();
      setFeedback(successText);
      startTransition(() => {
        router.refresh();
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de l'operation.",
      );
    } finally {
      setBusyId(null);
    }
  }

  if (students.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="Aucun etudiant"
        description="Aucune inscription etudiante n'a ete trouvee."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        <select
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          className="input sm:w-48"
        >
          <option value="ALL">Tous les statuts</option>
          <option value="PENDING">En attente</option>
          <option value="APPROVED">Approuves</option>
          <option value="REJECTED">Rejetes</option>
        </select>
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

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Matricule</th>
              <th className="px-4 py-3">Etudiant</th>
              <th className="px-4 py-3">Classe</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((s) => {
              const fullName =
                [s.etudiant?.nom, s.etudiant?.postNom, s.etudiant?.prenom]
                  .filter(Boolean)
                  .join(" ") || "Sans nom";
              const isRowBusy = busyId === s.id || isPending;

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
                  <td className="px-4 py-3 text-muted">
                    {s.classe ? `${s.classe.nom} (${s.classe.code})` : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge statut={s.statut ?? undefined} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() =>
                          runAction(
                            s.id,
                            () => approveStudent(s.id),
                            `Inscription de ${fullName} approuvee.`,
                          )
                        }
                        title="Approuver"
                        className="btn btn-ghost p-1.5 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() =>
                          runAction(
                            s.id,
                            () => rejectStudent(s.id),
                            `Inscription de ${fullName} rejetee.`,
                          )
                        }
                        title="Rejeter"
                        className="btn btn-ghost p-1.5 text-rose-400 hover:bg-rose-500/10 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() =>
                          runAction(
                            s.id,
                            () => resetStudentPassword(s.id),
                            `Mot de passe reinitialise pour ${fullName}.`,
                          )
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
    </div>
  );
}