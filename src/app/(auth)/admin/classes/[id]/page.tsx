import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  GraduationCap,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/lib/api/client";
import {
  fetchAdminClasseDetail,
  fetchAdminCourses,
  fetchAdminSchedules,
  fetchAdminStudents,
  type AdminClasseDetail,
  type AdminCourse,
  type AdminSchedule,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES, WEEKDAYS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail classe",
};

function dayLabel(value: number): string {
  return WEEKDAYS.find((d) => d.value === value)?.label ?? `Jour ${value}`;
}

interface ClasseDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminClasseDetailPage({
  params,
}: ClasseDetailPageProps) {
  const { id } = await params;

  let classe: AdminClasseDetail | null = null;
  let loadError: string | null = null;

  try {
    classe = await fetchAdminClasseDetail(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    loadError =
      err instanceof Error
        ? err.message
        : "Impossible de charger les details de cette classe.";
  }

  if (loadError || !classe) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Link
            href={ROUTES.ADMIN.CLASSES}
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux classes
          </Link>
        </div>

        <PageHeader
          title="Detail classe"
          description="Impossible de charger les informations de la classe."
        />

        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {loadError ?? "Erreur inconnue lors du chargement."}
        </div>
      </div>
    );
  }

  const [allStudents, allCourses, allSchedules] = await Promise.all([
    fetchAdminStudents().catch(() => [] as Inscription[]),
    fetchAdminCourses().catch(() => [] as AdminCourse[]),
    fetchAdminSchedules().catch(() => [] as AdminSchedule[]),
  ]);

  const classStudents = allStudents.filter((s) => s.classe?.id === classe!.id);
  const studentsCount =
    classStudents.length > 0
      ? classStudents.length
      : (classe._count?.inscriptions ?? classe.inscriptions?.length ?? 0);

  const filteredCourses = allCourses.filter(
    (c) => c.classe?.id === classe!.id,
  );
  const cours =
    filteredCourses.length > 0 ? filteredCourses : (classe.cours ?? []);

  const courseIds = new Set(cours.map((c) => c.id));
  const filteredSchedules = allSchedules.filter(
    (h) =>
      h.cours?.classe?.id === classe!.id ||
      (h.cours?.id ? courseIds.has(h.cours.id) : false),
  );
  const horaires =
    filteredSchedules.length > 0 ? filteredSchedules : (classe.horaires ?? []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link
          href={ROUTES.ADMIN.CLASSES}
          className="inline-flex items-center gap-1.5 text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux classes
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`${ROUTES.ADMIN.CLASSES}/${classe.id}/students`}
            className="btn btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
          >
            <Users className="h-4 w-4" />
            Etudiants ({studentsCount})
          </Link>
          <Link
            href={ROUTES.ADMIN.COURSES}
            className="btn btn-outline inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
          >
            <BookOpen className="h-4 w-4" />
            Cours ({cours.length})
          </Link>
          <Link
            href={ROUTES.ADMIN.SCHEDULES}
            className="btn btn-outline inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
          >
            <CalendarClock className="h-4 w-4" />
            Horaires ({horaires.length})
          </Link>
        </div>
      </div>

      <PageHeader
        title={`${classe.nom} (${classe.code})`}
        description={
          classe.anneeAcademique?.libelle
            ? `Annee academique ${classe.anneeAcademique.libelle}`
            : "Modules de la classe : cours, etudiants et horaires."
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href={`${ROUTES.ADMIN.CLASSES}/${classe.id}/students`}
          className="card p-5 transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Etudiants
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {studentsCount}
          </p>
          <p className="mt-1 text-xs text-primary">Gerer les etudiants →</p>
        </Link>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Cours
            </span>
            <BookOpen className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {cours.length}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Horaires
            </span>
            <CalendarClock className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {horaires.length}
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Cours de la classe
        </h2>
        {cours.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Aucun cours"
            description="Aucun cours n'est encore associe a cette classe."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cours.map((c) => (
              <div key={c.id} className="card p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted">
                    {c.code ?? "-"}
                  </span>
                  <Badge variant={c.isActive !== false ? "success" : "outline"}>
                    {c.isActive !== false ? "Actif" : "Inactif"}
                  </Badge>
                </div>
                <p className="mt-2 font-medium text-foreground">{c.titre}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Etudiants de la classe
          </h2>
          <Link
            href={`${ROUTES.ADMIN.CLASSES}/${classe.id}/students`}
            className="text-xs font-medium text-primary hover:underline"
          >
            Gerer statut, desactivation et suppression →
          </Link>
        </div>

        {classStudents.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Aucun etudiant"
            description="Aucun etudiant inscrit dans cette classe pour le moment."
          />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Matricule</th>
                  <th className="px-4 py-3">Nom complet</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {classStudents.map((s) => {
                  const fullName = [
                    s.etudiant?.nom,
                    s.etudiant?.postNom,
                    s.etudiant?.prenom,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr key={s.id} className="hover:bg-surface-hover/50">
                      <td className="px-4 py-3 font-mono text-xs text-muted">
                        {s.etudiant?.matricule ?? "-"}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {fullName || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge statut={s.statut ?? undefined} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Horaires de la classe
        </h2>
        {horaires.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="Aucun horaire"
            description="Aucun horaire n'est planifie pour cette classe."
          />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Jour</th>
                  <th className="px-4 py-3">Horaire</th>
                  <th className="px-4 py-3">Cours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {horaires.map((h) => (
                  <tr key={h.id} className="hover:bg-surface-hover/50">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {dayLabel(h.jourSemaine)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {h.heureDebut} - {h.heureFin}
                    </td>
                    <td className="px-4 py-3 text-foreground">
                      {h.cours?.titre ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}