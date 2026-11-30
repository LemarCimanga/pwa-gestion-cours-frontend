import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, GraduationCap, Users } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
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

  const inscriptions = classe.inscriptions ?? [];
  const cours = classe.cours ?? [];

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
            : "Details de la classe, cours et etudiants inscrits."
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Etudiants inscrits
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {inscriptions.length}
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
        <h2 className="text-base font-semibold text-foreground">
          Etudiants inscrits
        </h2>
        {inscriptions.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Aucun etudiant"
            description="Aucun etudiant n'est inscrit dans cette classe pour le moment."
          />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Matricule</th>
                  <th className="px-4 py-3">Nom complet</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inscriptions.map((inscription) => {
                  const fullName = [
                    inscription.etudiant?.nom,
                    inscription.etudiant?.postNom,
                    inscription.etudiant?.prenom,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <tr
                      key={inscription.id}
                      className="hover:bg-surface-hover/50"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-muted">
                        {inscription.etudiant?.matricule ?? "-"}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {fullName || "-"}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {inscription.etudiant?.email ?? "-"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge statut={inscription.statut ?? undefined} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}