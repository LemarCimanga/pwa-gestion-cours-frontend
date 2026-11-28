"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw, Search, User, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  approveStudent,
  rejectStudent,
  resetStudentPassword,
  type Inscription,
} from "@/lib/api/admin";
import { INSCRIPTION_STATUS, ROUTES } from "@/lib/constants";

type Filter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

interface StudentsTableProps {
  students: Inscription[];
}

export function StudentsTable({ students }: StudentsTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [confirmAction, setConfirmAction] = useState<{
    type: "approve" | "reject" | "reset";
    student: Inscription;
  } | null>(null);
  const [loadingAction, setLoadingAction] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchStatus = filter === "ALL" || s.statut === filter;
      if (!matchStatus) return false;
      if (!q) return true;
      const e = s.etudiant;
      const haystack = [e?.nom, e?.postNom, e?.prenom, e?.email, e?.matricule]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [students, search, filter]);

  const handleAction = async () => {
    if (!confirmAction) return;
    setLoadingAction(true);
    try {
      const { type, student } = confirmAction;
      if (type === "approve") {
        await approveStudent(student.id);
        toast.success("Inscription approuvee. Un email a ete envoye.");
      } else if (type === "reject") {
        await rejectStudent(student.id);
        toast.success("Inscription rejetee.");
      } else if (type === "reset") {
        await resetStudentPassword(student.id);
        toast.success("Nouveau mot de passe genere et envoye par email.");
      }
      setConfirmAction(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Une erreur est survenue.",
      );
    } finally {
      setLoadingAction(false);
    }
  };

  const confirmTitle =
    confirmAction?.type === "approve"
      ? "Approuver cette inscription ?"
      : confirmAction?.type === "reject"
        ? "Rejeter cette inscription ?"
        : confirmAction?.type === "reset"
          ? "Reinitialiser le mot de passe ?"
          : "";

  const confirmDescription =
    confirmAction?.type === "approve"
      ? "Un email avec un mot de passe genere sera envoye a l'etudiant."
      : confirmAction?.type === "reject"
        ? "L'etudiant ne pourra plus se connecter avec cette inscription."
        : confirmAction?.type === "reset"
          ? "Un nouveau mot de passe sera genere et envoye par email. L'ancien ne sera plus valide."
          : "";

  const confirmLabel =
    confirmAction?.type === "approve"
      ? "Approuver"
      : confirmAction?.type === "reject"
        ? "Rejeter"
        : confirmAction?.type === "reset"
          ? "Reinitialiser"
          : "Confirmer";

  const confirmVariant =
    confirmAction?.type === "approve" ? "primary" : "danger";

  return (
    <div className="space-y-4">
      {/* Barre de recherche + filtres */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Rechercher un etudiant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as Filter)}
          defaultValue="ALL"
        >
          <TabsList aria-label="Filtrer les etudiants">
            <TabsTrigger value="ALL">Tous</TabsTrigger>
            <TabsTrigger value="PENDING">En attente</TabsTrigger>
            <TabsTrigger value="APPROVED">Approuves</TabsTrigger>
            <TabsTrigger value="REJECTED">Rejetes</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Table */}
      {students.length === 0 ? (
        <EmptyState
          icon={User}
          title="Aucune inscription"
          description="Les nouvelles demandes d'inscription apparaitront ici."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Etudiant</TableHead>
              <TableHead>Matricule</TableHead>
              <TableHead>Classe</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableEmpty colSpan={5}>
                Aucun resultat pour cette recherche.
              </TableEmpty>
            ) : (
              filtered.map((s) => {
                const e = s.etudiant;
                const fullName = e
                  ? [e.nom, e.postNom, e.prenom]
                      .filter(Boolean)
                      .join(" ")
                      .trim()
                  : "Inconnu";

                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link
                        href={`${ROUTES.ADMIN.STUDENTS}/${s.id}`}
                        className="block"
                      >
                        <p className="font-medium text-foreground hover:text-primary">
                          {fullName}
                        </p>
                        <p className="text-xs text-muted">
                          {e?.email ?? "-"}
                        </p>
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-muted">
                      {e?.matricule ?? <span className="text-subtle">-</span>}
                    </TableCell>
                    <TableCell className="text-muted">
                      {s.classe?.nom ?? <span className="text-subtle">-</span>}
                    </TableCell>
                    <TableCell>
                      <StatusBadge statut={s.statut} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {s.statut === INSCRIPTION_STATUS.PENDING && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  type: "approve",
                                  student: s,
                                })
                              }
                            >
                              <CheckCircle2 className="h-4 w-4 text-success" />
                              Approuver
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setConfirmAction({
                                  type: "reject",
                                  student: s,
                                })
                              }
                            >
                              <XCircle className="h-4 w-4 text-danger" />
                              Rejeter
                            </Button>
                          </>
                        )}
                        {s.statut === INSCRIPTION_STATUS.APPROVED && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({ type: "reset", student: s })
                            }
                          >
                            <RotateCcw className="h-4 w-4 text-muted" />
                            Reset pwd
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      )}

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleAction}
        loading={loadingAction}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        variant={confirmVariant}
      />
    </div>
  );
}