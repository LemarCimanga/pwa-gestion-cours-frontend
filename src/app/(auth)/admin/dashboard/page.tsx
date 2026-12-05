import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  FileUp,
  School,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { useSessionServer } from "@/lib/auth/session-server";
import {
  fetchAdminStudents,
  fetchAdminClasses,
  fetchAdminCourses,
  type AdminClasse,
  type AdminCourse,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tableau de bord",
};

function normalizeStatut(statut?: string | null): string {
  const value = (statut ?? "").trim().toUpperCase();
  if (value === "APPROVED") return "VALIDEE";
  if (value === "PENDING") return "EN_ATTENTE";
  if (value === "REJECTED") return "REJETEE";
  if (value === "DISABLED") return "BLOQUEE";
  return value;
}

export default async function AdminDashboardPage() {
  const session = await useSessionServer();

  let students: Inscription[] = [];
  let classes: AdminClasse[] = [];
  let courses: AdminCourse[] = [];

  try {
    const [studentsData, classesData, coursesData] = await Promise.all([
      fetchAdminStudents(),
      fetchAdminClasses(),
      fetchAdminCourses(),
    ]);
    students = studentsData;
    classes = classesData;
    courses = coursesData;
  } catch {
    // Dashboard affichera les valeurs par defaut
  }

  const pendingStudents = students.filter(
    (s) => normalizeStatut(s.statut) === "EN_ATTENTE",
  ).length;
  const activeStudents = students.filter(
    (s) => normalizeStatut(s.statut) === "VALIDEE",
  ).length;

  const firstName = session?.name?.split(" ")[0] ?? "Admin";

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Bonjour, ${firstName}`}
        description="Vue d'ensemble de votre espace pedagogique centralise par classe."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Etudiants valides"
          value={activeStudents}
          icon={Users}
          variant="primary"
          href={ROUTES.ADMIN.CLASSES}
        />
        <StatCard
          label="En attente"
          value={pendingStudents}
          icon={ClipboardCheck}
          variant="warning"
          href={ROUTES.ADMIN.CLASSES}
        />
        <StatCard
          label="Classes"
          value={classes.length}
          icon={School}
          variant="info"
          href={ROUTES.ADMIN.CLASSES}
        />
        <StatCard
          label="Cours"
          value={courses.length}
          icon={BookOpen}
          variant="success"
          href={ROUTES.ADMIN.CLASSES}
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Inscriptions en attente
          </h2>
          <Link
            href={ROUTES.ADMIN.CLASSES}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Gerer via Classes
          </Link>
        </div>

        {pendingStudents === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Aucune inscription en attente"
            description="Les nouvelles demandes d'inscription apparaitront ici."
          />
        ) : (
          <div className="rounded-md border border-border bg-surface">
            <p className="p-4 text-sm text-muted">
              <strong className="text-foreground">{pendingStudents}</strong>{" "}
              inscription
              {pendingStudents > 1 ? "s" : ""} en attente de validation dans
              les classes.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Raccourcis pedagogiques
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={ROUTES.ADMIN.CLASSES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <School className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Classes</p>
              <p className="text-xs text-muted">Cours, horaires & etudiants</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.GRADES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-info/10 text-info">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Cotes</p>
              <p className="text-xs text-muted">Evaluations & publication 24h</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.EVALUATIONS_TP_QUIZ}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-success/10 text-success">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">TP & Quiz</p>
              <p className="text-xs text-muted">Sujets & quiz par cours</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.ATTENDANCES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 text-accent">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Presences</p>
              <p className="text-xs text-muted">Seances, appel & export PDF</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}