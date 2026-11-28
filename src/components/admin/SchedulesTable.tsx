"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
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
  deleteAdminSchedule,
  type AdminSchedule,
} from "@/lib/api/admin";
import { WEEKDAYS } from "@/lib/constants";

interface SchedulesTableProps {
  schedules: AdminSchedule[];
}

export function SchedulesTable({ schedules }: SchedulesTableProps) {
  const router = useRouter();
  const [deletingSchedule, setDeletingSchedule] =
    useState<AdminSchedule | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const sorted = useMemo(() => {
    return [...schedules].sort((a, b) => {
      if (a.jourSemaine !== b.jourSemaine) {
        return a.jourSemaine - b.jourSemaine;
      }
      return a.heureDebut.localeCompare(b.heureDebut);
    });
  }, [schedules]);

  const handleDelete = async () => {
    if (!deletingSchedule) return;
    setLoadingDelete(true);
    try {
      await deleteAdminSchedule(deletingSchedule.id);
      toast.success("Horaire supprime.");
      setDeletingSchedule(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la suppression.",
      );
    } finally {
      setLoadingDelete(false);
    }
  };

  const getDayLabel = (value: number) => {
    return WEEKDAYS.find((d) => d.value === value)?.label ?? "-";
  };

  if (schedules.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="Aucun horaire"
        description="Commencez par planifier un cours dans une salle."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Table className="rounded-md border border-border bg-surface">
        <TableHeader>
          <TableRow>
            <TableHead>Jour</TableHead>
            <TableHead>Horaire</TableHead>
            <TableHead>Cours</TableHead>
            <TableHead>Classe</TableHead>
            <TableHead>Salle</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 ? (
            <TableEmpty colSpan={6}>Aucun horaire.</TableEmpty>
          ) : (
            sorted.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <Badge variant="primary">{getDayLabel(s.jourSemaine)}</Badge>
                </TableCell>
                <TableCell className="font-mono text-sm text-muted">
                  {s.heureDebut} &ndash; {s.heureFin}
                </TableCell>
                <TableCell>
                  <p className="font-medium text-foreground">
                    {s.cours?.titre ?? "-"}
                  </p>
                  <p className="font-mono text-xs text-muted">
                    {s.cours?.code ?? ""}
                  </p>
                </TableCell>
                <TableCell className="text-muted">
                  {s.cours?.classe?.nom ?? "-"}
                </TableCell>
                <TableCell className="text-muted">
                  {s.salle?.nom ?? "-"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingSchedule(s)}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                    Supprimer
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={!!deletingSchedule}
        onClose={() => setDeletingSchedule(null)}
        onConfirm={handleDelete}
        loading={loadingDelete}
        title="Supprimer cet horaire ?"
        description="Cet horaire sera definitivement supprime."
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}