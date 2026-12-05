import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, School, Users } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { CreateClasseButton } from "@/components/admin/CreateClasseButton";
import {
  fetchAdminClasses,
  type AdminClasse,
} from "@/lib/api/admin";
import { fetchYears, type AcademicYear } from "@/lib/api/public";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Classes",
};

export default async function AdminClassesPage() {
  const [classes, years] = await Promise.all([
    fetchAdminClasses().catch(() => [] as AdminClasse[]),
    fetchYears().catch(() => [] as AcademicYear[]),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes"
        description="Point d'entree centralise pour gerer les cours, horaires et etudiants par classe."
        action={<CreateClasseButton years={years} />}
      />

      {classes.length === 0 ? (
        <EmptyState
          icon={School}
          title="Aucune classe"
          description="Commencez par creer une classe pour organiser vos cours, horaires et etudiants."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((classe) => {
            const studentCount = classe._count?.inscriptions ?? 0;
            const courseCount = classe._count?.cours ?? 0;

            return (
              <Link
                key={classe.id}
                href={`${ROUTES.ADMIN.CLASSES}/${classe.id}`}
                className="card card-glow group block p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <School className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-surface-hover px-2.5 py-0.5 font-mono text-xs font-medium text-muted">
                    {classe.code}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-foreground group-hover:text-primary">
                  {classe.nom}
                </h3>
                {classe.anneeAcademique?.libelle && (
                  <p className="mt-1 text-xs text-muted">
                    Annee {classe.anneeAcademique.libelle}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {studentCount} etudiant{studentCount > 1 ? "s" : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {courseCount} cours{courseCount > 1 ? "s" : ""}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}