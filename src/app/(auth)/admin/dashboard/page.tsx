import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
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
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tableau de bord",
};

export default async function AdminDashboardPage() {
  const session = await useSessionServer();

  let students: Awaited<ReturnType<typeof fetchAdminStudents>> = [];
  let classes: Awaited<ReturnType<typeof fetchAdminClasses>> = [];
  let courses: Awaited<ReturnType<typeof fetchAdminCourses>> = [];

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
    (s) => s.statut === "PENDING",
  ).length;
  const activeStudents = students.filter(
    (s) => s.statut === "APPROVED",
  ).length;

  const firstName = session?.name?.split(" ")[0] ?? "Admin";

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Bonjour, ${firstName}`}
        description="Vue d'ensemble de votre cabinet academique."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Etudiants approuves"
          value={activeStudents}
          icon={Users}
          variant="primary"
          href={ROUTES.ADMIN.STUDENTS}
        />
        <StatCard
          label="En attente"
          value={pendingStudents}
          icon={ClipboardCheck}
          variant="warning"
          href={ROUTES.ADMIN.STUDENTS}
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
          href={ROUTES.ADMIN.COURSES}
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            Inscriptions en attente
          </h2>
          <Link
            href={ROUTES.ADMIN.STUDENTS}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Voir tout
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
              {pendingStudents > 1 ? "s" : ""} en attente de validation.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Raccourcis
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={ROUTES.ADMIN.STUDENTS}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Etudiants</p>
              <p className="text-xs text-muted">Gerer les inscriptions</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.CLASSES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-info/10 text-info">
              <School className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Classes</p>
              <p className="text-xs text-muted">Gerer les promotions</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.COURSES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-success/10 text-success">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Cours</p>
              <p className="text-xs text-muted">Gerer le catalogue</p>
            </div>
          </Link>

          <Link
            href={ROUTES.ADMIN.SCHEDULES}
            className="card flex items-center gap-3 p-4 hover:bg-surface-hover"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/10 text-accent">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Horaires</p>
              <p className="text-xs text-muted">Planifier les cours</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}