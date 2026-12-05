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
  type AdminCourse,
  type AdminQuiz,
  type AdminTp,
} from "@/lib/api/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Depot TP & Quiz — Prof / Staff",
};

function formatCourseLabel(
  cours: { id: string; titre: string; code: string } | null | undefined,
  coursId: string | null | undefined,
  coursesById: Map<string, AdminCourse>,
): string {
  if (cours) {
    const parentCourse = coursesById.get(cours.id);
    const classSuffix = parentCourse?.classe?.nom
      ? ` · ${parentCourse.classe.nom}`
      : "";
    return `${cours.code} — ${cours.titre}${classSuffix}`;
  }
  if (coursId) {
    const matched = coursesById.get(coursId);
    if (matched) {
      const classSuffix = matched.classe?.nom
        ? ` · ${matched.classe.nom}`
        : "";
      return `${matched.code} — ${matched.titre}${classSuffix}`;
    }
    return coursId;
  }
  return "—";
}

export default async function AdminTpAndQuizPage() {
  const [courses, tps, quizzes] = await Promise.all([
    fetchAdminCourses().catch(() => [] as AdminCourse[]),
    fetchAdminTps().catch(() => [] as AdminTp[]),
    fetchAdminQuizzes().catch(() => [] as AdminQuiz[]),
  ]);

  const coursesById = new Map<string, AdminCourse>(
    courses.map((course) => [course.id, course]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Depot des TP & Quiz"
        description="Deposez les travaux pratiques et creez les quiz rattaches a chaque cours de classe."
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
              title="Aucun TP depose"
              description="Cliquez sur « Deposer un TP » pour publier un sujet lie a un cours."
              action={<CreateTpButton courses={courses} />}
            />
          ) : (
            <Table className="rounded-md border border-border bg-surface">
              <TableHeader>
                <TableRow>
                  <TableHead>TP</TableHead>
                  <TableHead>Cours / Classe</TableHead>
                  <TableHead>Echeance</TableHead>
                  <TableHead>Ressource</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tps.map((tp) => {
                  const resumeTexte = tp.consignes ?? tp.description;
                  return (
                    <TableRow key={tp.id}>
                      <TableCell>
                        <p className="font-medium text-foreground">{tp.titre}</p>
                        {resumeTexte && (
                          <p className="line-clamp-1 text-xs text-muted">
                            {resumeTexte}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-muted">
                        {formatCourseLabel(tp.cours, tp.coursId, coursesById)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted">
                        {tp.dateLimite ?? "—"}
                      </TableCell>
                      <TableCell>
                        {tp.ressourceUrl || tp.ressourcePdfBase64 ? (
                          <Badge variant="info">Fichier / Lien</Badge>
                        ) : (
                          <span className="text-xs text-muted">Consignes</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="quizzes">
          {quizzes.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="Aucun quiz cree"
              description="Cliquez sur « Creer un Quiz » pour preparer une evaluation liee a un cours."
              action={<CreateQuizButton courses={courses} />}
            />
          ) : (
            <Table className="rounded-md border border-border bg-surface">
              <TableHeader>
                <TableRow>
                  <TableHead>Quiz</TableHead>
                  <TableHead>Cours / Classe</TableHead>
                  <TableHead>Duree</TableHead>
                  <TableHead>Bareme</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quizzes.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium text-foreground">
                      {q.titre}
                    </TableCell>
                    <TableCell className="text-muted">
                      {formatCourseLabel(q.cours, q.coursId, coursesById)}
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