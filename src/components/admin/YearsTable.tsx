"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, Lock } from "lucide-react";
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
import { closeYear, type AdminAcademicYear } from "@/lib/api/admin";

interface YearsTableProps {
  years: AdminAcademicYear[];
}

function isYearClosed(year: AdminAcademicYear): boolean {
  if (typeof year.isClosed === "boolean") return year.isClosed;
  if (year.statut && year.statut.toUpperCase() === "CLOSED") return true;
  if (typeof year.isActive === "boolean") return !year.isActive;
  return false;
}

export function YearsTable({ years }: YearsTableProps) {
  const router = useRouter();
  const [targetYear, setTargetYear] = useState<AdminAcademicYear | null>(null);
  const [closing, setClosing] = useState(false);

  const handleCloseYear = async () => {
    if (!targetYear) return;
    setClosing(true);
    try {
      await closeYear(targetYear.id);
      toast.success(`Année académique « ${targetYear.libelle} » clôturée.`);
      setTargetYear(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la clôture.",
      );
    } finally {
      setClosing(false);
    }
  };

  if (years.length === 0) {
    return (
      <EmptyState
        icon={CalendarRange}
        title="Aucune année académique"
        description="Les années académiques configurées dans le système apparaîtront ici."
      />
    );
  }

  return (
    <div className="space-y-4">
      <Table className="rounded-md border border-border bg-surface">
        <TableHeader>
          <TableRow>
            <TableHead>Année académique</TableHead>
            <TableHead>Classes</TableHead>
            <TableHead>Inscriptions</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {years.length === 0 ? (
            <TableEmpty colSpan={5}>Aucune année académique.</TableEmpty>
          ) : (
            years.map((year) => {
              const closed = isYearClosed(year);
              return (
                <TableRow key={year.id}>
                  <TableCell className="font-medium text-foreground">
                    {year.libelle}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted">
                    {year._count?.classes ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted">
                    {year._count?.inscriptions ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={closed ? "outline" : "success"}>
                      {closed ? "Clôturée" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={closed}
                      onClick={() => setTargetYear(year)}
                    >
                      <Lock className="mr-1.5 h-3.5 w-3.5" />
                      {closed ? "Clôturée" : "Clôturer"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={!!targetYear}
        onClose={() => setTargetYear(null)}
        onConfirm={handleCloseYear}
        loading={closing}
        title={`Clôturer l'année ${targetYear?.libelle ?? ""} ?`}
        description="Cette action verrouille l'année académique sélectionnée. Confirmez uniquement si la clôture est définitive."
        confirmLabel="Confirmer la clôture"
        variant="danger"
      />
    </div>
  );
}