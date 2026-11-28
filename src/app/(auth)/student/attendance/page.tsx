import type { Metadata } from "next";
import { UserCheck } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchStudentAttendances } from "@/lib/api/student";

export const metadata: Metadata = {
  title: "Mes présences",
};

function renderStatutBadge(statut: string) {
  switch (statut.toUpperCase()) {
    case "PRESENT":
      return <Badge variant="success">Présent</Badge>;
    case "LATE":
      return <Badge variant="warning">Retard</Badge>;
    case "ABSENT":
      return <Badge variant="danger">Absent</Badge>;
    case "JUSTIFIED":
      return <Badge variant="info">Justifié</Badge>;
    default:
      return <Badge variant="outline">{statut}</Badge>;
  }
}

export default async function StudentAttendancePage() {
  const data = await fetchStudentAttendances().catch(() => undefined);
  const stats = data?.stats;
  const historique = Array.isArray(data?.historique) ? data.historique : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes présences"
        description="Suivez votre taux de présence et l'historique de vos séances."
      />

      {stats && (
        <div className="grid gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted">Taux présence</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-xl font-bold text-primary">
                {stats.tauxPresence !== undefined
                  ? `${stats.tauxPresence}%`
                  : "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted">Présences</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-xl font-bold text-foreground">
                {stats.present ?? 0}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted">Retards</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-xl font-bold text-foreground">
                {stats.late ?? 0}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted">Absences</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-xl font-bold text-foreground">
                {stats.absent ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {historique.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="Aucune présence enregistrée"
          description="Vos présences, retards et absences apparaîtront ici."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Cours</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Motif</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {historique.map((row, idx) => {
              const record =
                typeof row === "object" && row !== null
                  ? (row as Record<string, unknown>)
                  : {};
              const coursObj =
                typeof record.cours === "object" && record.cours !== null
                  ? (record.cours as Record<string, unknown>)
                  : {};
              const statut =
                typeof record.statut === "string" ? record.statut : "—";
              return (
                <TableRow
                  key={typeof record.id === "string" ? record.id : idx}
                >
                  <TableCell className="font-mono text-xs text-muted">
                    {typeof record.dateSeance === "string"
                      ? record.dateSeance
                      : "—"}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {typeof coursObj.titre === "string"
                      ? coursObj.titre
                      : "Cours"}
                  </TableCell>
                  <TableCell>{renderStatutBadge(statut)}</TableCell>
                  <TableCell className="text-sm text-muted">
                    {typeof record.motif === "string" ? record.motif : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}