import type { Metadata } from "next";
import { FileUp, HelpCircle } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreateTpButton } from "@/components/admin/CreateTpButton";
import { CreateQuizButton } from "@/components/admin/CreateQuizButton";
import {
  fetchAdminCourses,
  fetchAdminQuizzes,
  fetchAdminTps,
} from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Dépôt TP & Quiz — Prof / Staff",
};

export default async function AdminTpAndQuizPage() {
  const [courses, tps, quizzes] = await Promise.all([
    fetchAdminCourses().catch(() => []),
    fetchAdminTps(),
    fetchAdminQuizzes(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dépôt des TP & Quiz"
        description="Déposez les travaux pratiques et créez les quiz destinés aux étudiants par cours."
        action={
          <div className="flex flex-wrap gap-2">
            <CreateTpButton courses={courses} />
            <CreateQuizButton courses={courses} />
          </div>
        }
      />

      <Tabs defaultValue="tps" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tps">
            <FileUp className="mr-1.5 h-4 w-4" />
            Travaux Pratiques ({tps.length})
          </TabsTrigger>
          <TabsTrigger value="quizzes">
            <HelpCircle className="mr-1.5 h-4 w-4" />
            Quiz ({quizzes.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tps">
          {tps.length === 0 ? (
            <EmptyState
              icon={FileUp}
              title="Aucun TP déposé"
              description="Cliquez sur « Déposer un TP » pour publier un sujet pour un cours."
              action={<CreateTpButton courses={courses} />}
            />
          ) : (
            <Table className="rounded-md border border-border bg-surface">
              <TableHeader>
                <TableRow>
                  <TableHead>TP</TableHead>
                  <TableHead>Cours</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead>Ressource</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tps.map((tp) => (
                  <TableRow key={tp.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{tp.titre}</p>
                      {tp.description && (
                        <p className="text-xs text-muted line-clamp-1">
                          {tp.description}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted">
                      {tp.cours
                        ? `${tp.cours.code} — ${tp.cours.titre}`
                        : tp.coursId ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted">
                      {tp.dateLimite ?? "—"}
                    </TableCell>
                    <TableCell>
                      {tp.ressourceUrl ? (
                        <Badge variant="info">Lien joint</Badge>
                      ) : (
                        <span className="text-xs text-muted">Texte</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="quizzes">
          {quizzes.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="Aucun quiz créé"
              description="Cliquez sur « Créer un Quiz » pour préparer une évaluation interactive."
              action={<CreateQuizButton courses={courses} />}
            />
          ) : (
            <Table className="rounded-md border border-border bg-surface">
              <TableHeader>
                <TableRow>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Cours</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead>Barème</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quizzes.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium text-foreground">
                      {q.titre}
                    </TableCell>
                    <TableCell className="text-muted">
                      {q.cours
                        ? `${q.cours.code} — ${q.cours.titre}`
                        : q.coursId ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted">
                      {q.dureeMinutes ? `${q.dureeMinutes} min` : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted">
                      {q.bareme ? `/${q.bareme}` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}