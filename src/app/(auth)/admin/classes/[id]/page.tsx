import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  DoorOpen,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ApiError } from "@/lib/api/client";
import {
  fetchAdminClasseDetail,
  type AdminClasseDetail,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail classe",
};

const JOURS_SEMAINE: Record<number, string> = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
  7: "Dimanche",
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

        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {loadError ?? "Erreur inconnue lors du chargement."}
        </div>
      </div>
    );
  }

  const studentsCount =
    classe._count?.inscriptions ?? classe.inscriptions?.length ?? 0;
  const cours = classe.cours ?? [];
  const horaires = classe.horaires ?? [];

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
            ? `Annee academique ${classe.anneeAcademique.libelle}`
            : "Details de la classe, cours et horaires."
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Etudiants inscrits
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {studentsCount}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Cours rattaches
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
              Seances planifiees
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
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      c.isActive !== false
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-zinc-500/15 text-zinc-400"
                    }`}
                  >
                    {c.isActive !== false ? "Actif" : "Inactif"}
                  </span>
                </div>
                <p className="mt-2 font-medium text-foreground">{c.titre}</p>
              </div>
            ))}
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
                  <th className="px-4 py-3">Salle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {horaires.map((h) => (
                  <tr key={h.id} className="hover:bg-surface-hover/50">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {JOURS_SEMAINE[h.jourSemaine] ?? `Jour ${h.jourSemaine}`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">
                      {h.heureDebut} - {h.heureFin}
                    </td>
                    <td className="px-4 py-3 text-foreground">
                      {h.cours?.titre ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {h.salle?.nom ? (
                        <span className="inline-flex items-center gap-1.5">
                          <DoorOpen className="h-3.5 w-3.5 text-primary" />
                          {h.salle.nom}
                        </span>
                      ) : (
                        "-"
                      )}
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