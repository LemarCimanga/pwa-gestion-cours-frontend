import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchStudentSchedules } from "@/lib/api/student";

export const metadata: Metadata = {
  title: "Mon emploi du temps",
};

const JOURS: Record<number, string> = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
};

export default async function StudentSchedulesPage() {
  const schedules = await fetchStudentSchedules().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mon emploi du temps"
        description="Consultez les jours, horaires et salles de vos cours."
      />

      {schedules.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Aucun horaire planifié"
          description="Votre emploi du temps apparaîtra ici dès sa publication."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Jour</TableHead>
              <TableHead>Horaire</TableHead>
              <TableHead>Cours</TableHead>
              <TableHead>Salle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {schedules.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium text-foreground">
                  {JOURS[s.jourSemaine] ?? `Jour ${s.jourSemaine}`}
                </TableCell>
                <TableCell className="font-mono text-xs text-primary">
                  {s.heureDebut} – {s.heureFin}
                </TableCell>
                <TableCell className="text-foreground">
                  {s.cours ? `${s.cours.code} — ${s.cours.titre}` : "Cours"}
                </TableCell>
                <TableCell className="text-muted">
                  {s.salle?.nom ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}