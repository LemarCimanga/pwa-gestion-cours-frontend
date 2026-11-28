import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Calendar, Users } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { fetchAdminClasseDetail } from "@/lib/api/admin";
import { ROUTES, INSCRIPTION_STATUS } from "@/lib/constants";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Detail de la classe",
};

export default async function ClasseDetailPage({ params }: PageProps) {
  const { id } = await params;

  const classe = await fetchAdminClasseDetail(id).catch(() => notFound());

  const inscriptions = classe.inscriptions ?? [];
  const cours = classe.cours ?? [];
  const approved = inscriptions.filter((i) => i.statut === "APPROVED");
  const pending = inscriptions.filter((i) => i.statut === "PENDING");

  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.ADMIN.CLASSES}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-fast hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux classes
      </Link>

      <PageHeader
        title={classe.nom}
        description={`Code ${classe.code}${
          classe.anneeAcademique?.libelle
            ? ` - Annee ${classe.anneeAcademique.libelle}`
            : ""
        }`}
      />

      <Tabs defaultValue="students">
        <TabsList aria-label="Sections de la classe">
          <TabsTrigger value="students">
            <Users className="mr-1.5 h-4 w-4" />
            Etudiants ({inscriptions.length})
          </TabsTrigger>
          <TabsTrigger value="courses">
            <BookOpen className="mr-1.5 h-4 w-4" />
            Cours ({cours.length})
          </TabsTrigger>
          <TabsTrigger value="schedule">
            <Calendar className="mr-1.5 h-4 w-4" />
            Horaires
          </TabsTrigger>
        </TabsList>

        {/* Onglet Etudiants */}
        <TabsContent value="students" keepMounted>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="success">
                {approved.length} approuve{approved.length > 1 ? "s" : ""}
              </Badge>
              <Badge variant="warning">
                {pending.length} en attente
              </Badge>
            </div>

            {inscriptions.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Aucun etudiant"
                description="Les etudiants inscrits dans cette classe apparaitront ici."
              />
            ) : (
              <div className="overflow-hidden rounded-md border border-border bg-surface">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Etudiant</TableHead>
                      <TableHead>Matricule</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-right">Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inscriptions.map((inscription) => {
                      const e = inscription.etudiant;
                      const fullName = e
                        ? [e.nom, e.postNom, e.prenom]
                            .filter(Boolean)
                            .join(" ")
                            .trim()
                        : "Inconnu";

                      return (
                        <TableRow key={inscription.id}>
                          <TableCell className="font-medium text-foreground">
                            {fullName}
                          </TableCell>
                          <TableCell className="font-mono text-muted">
                            {e?.matricule ?? (
                              <span className="text-subtle">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-muted">
                            {e?.email ?? (
                              <span className="text-subtle">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <StatusBadge statut={inscription.statut} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Onglet Cours */}
        <TabsContent value="courses" keepMounted>
          {cours.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Aucun cours"
              description="Les cours actifs de cette classe apparaitront ici."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {cours.map((c) => (
                <div key={c.id} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted">{c.code}</p>
                      <h4 className="mt-1 truncate text-sm font-semibold text-foreground">
                        {c.titre}
                      </h4>
                    </div>
                    {c.isActive !== undefined && (
                      <Badge variant={c.isActive ? "success" : "outline"}>
                        {c.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Onglet Horaires */}
        <TabsContent value="schedule">
          <EmptyState
            icon={Calendar}
            title="Horaires a venir"
            description="La gestion des horaires sera disponible dans une prochaine etape."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------- Sous-composant ----------

function StatusBadge({ statut }: { statut?: string }) {
  if (statut === INSCRIPTION_STATUS.APPROVED) {
    return <Badge variant="success">Approuve</Badge>;
  }
  if (statut === INSCRIPTION_STATUS.PENDING) {
    return <Badge variant="warning">En attente</Badge>;
  }
  if (statut === INSCRIPTION_STATUS.REJECTED) {
    return <Badge variant="danger">Rejete</Badge>;
  }
  return <Badge variant="outline">-</Badge>;
}