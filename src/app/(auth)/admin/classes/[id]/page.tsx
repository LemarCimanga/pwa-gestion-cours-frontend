import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarClock, Users } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { ClassHubManager } from "@/components/admin/ClassHubManager";
import { ApiError } from "@/lib/api/client";
import {
  fetchAdminClasseDetail,
  fetchAdminCourses,
  fetchAdminRooms,
  fetchAdminSchedules,
  fetchAdminStudents,
  type AdminClasseDetail,
  type AdminCourse,
  type AdminRoom,
  type AdminSchedule,
  type Inscription,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail classe",
};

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

        <div className="rounded-md border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {loadError ?? "Erreur inconnue lors du chargement."}
        </div>
      </div>
    );
  }

  const [allStudents, allCourses, allSchedules, allRooms] = await Promise.all([
    fetchAdminStudents().catch(() => [] as Inscription[]),
    fetchAdminCourses().catch(() => [] as AdminCourse[]),
    fetchAdminSchedules().catch(() => [] as AdminSchedule[]),
    fetchAdminRooms().catch(() => [] as AdminRoom[]),
  ]);

  const classStudents = allStudents.filter(
    (s) => (s.classe?.id ?? s.classeId) === classe!.id,
  );
  const studentsCount =
    classStudents.length > 0
      ? classStudents.length
      : (classe._count?.inscriptions ?? 0);

  const coursesFromApi = allCourses.filter(
    (c) => (c.classe?.id ?? c.classeId) === classe!.id,
  );
  const cours: AdminCourse[] =
    coursesFromApi.length > 0
      ? coursesFromApi
      : (classe.cours ?? []).map((c) => ({
          id: c.id,
          titre: c.titre,
          code: c.code ?? "",
          description: c.description ?? null,
          volumeHoraire: c.volumeHoraire ?? 0,
          isActive: c.isActive ?? false,
          classeId: classe!.id,
          classe: { id: classe!.id, nom: classe!.nom },
        }));

  const courseIds = new Set(cours.map((c) => c.id));
  const schedulesFromApi = allSchedules.filter(
    (h) =>
      (h.cours?.classe?.id ?? h.cours?.classeId) === classe!.id ||
      (h.cours?.id ? courseIds.has(h.cours.id) : false),
  );
  const horaires: AdminSchedule[] =
    schedulesFromApi.length > 0
      ? schedulesFromApi
      : (classe.horaires ?? []).map((h) => ({
          id: h.id,
          jourSemaine: h.jourSemaine,
          heureDebut: h.heureDebut,
          heureFin: h.heureFin,
          cours: h.cours
            ? {
                id: h.cours.id ?? "",
                titre: h.cours.titre,
                code: h.cours.code ?? "",
                classeId: classe!.id,
                classe: { id: classe!.id, nom: classe!.nom },
              }
            : null,
          salle: h.salle ? { id: h.salle.id, nom: h.salle.nom } : null,
        }));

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
        title={`${classe.nom} (${classe.code})`}
        description={
          classe.anneeAcademique?.libelle
            ? `Annee academique ${classe.anneeAcademique.libelle} — Cours, Horaires et Etudiants`
            : "Gestion des Cours, Horaires et Etudiants de la classe."
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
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

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Etudiants
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {studentsCount}
          </p>
        </div>
      </div>

      <ClassHubManager
        classeId={classe.id}
        initialCourses={cours}
        initialSchedules={horaires}
        initialStudents={classStudents}
        rooms={allRooms}
      />
    </div>
  );
}