import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, School, UserCheck } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { fetchAdminStudents } from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detail etudiant",
};

interface StudentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminStudentDetailPage({
  params,
}: StudentDetailPageProps) {
  const { id } = await params;
  const students = await fetchAdminStudents().catch(() => []);
  const inscription = students.find((s) => s.id === id);

  if (!inscription) {
    notFound();
  }

  const fullName =
    [
      inscription.etudiant?.nom,
      inscription.etudiant?.postNom,
      inscription.etudiant?.prenom,
    ]
      .filter(Boolean)
      .join(" ") || "Etudiant";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Link
          href={ROUTES.ADMIN.STUDENTS}
          className="inline-flex items-center gap-1.5 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux etudiants
        </Link>
      </div>

      <PageHeader
        title={fullName}
        description={
          inscription.etudiant?.matricule
            ? `Matricule : ${inscription.etudiant.matricule}`
            : "Dossier d'inscription de l'etudiant."
        }
        action={<StatusBadge statut={inscription.statut ?? undefined} />}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card space-y-3 p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Coordonnees
          </h2>
          <div className="flex items-center gap-2.5 text-sm text-muted">
            <Mail className="h-4 w-4 text-primary" />
            <span>{inscription.etudiant?.email ?? "Non renseigne"}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-muted">
            <Phone className="h-4 w-4 text-primary" />
            <span>{inscription.etudiant?.telephone ?? "Non renseigne"}</span>
          </div>
        </div>

        <div className="card space-y-3 p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Affectation academique
          </h2>
          <div className="flex items-center gap-2.5 text-sm text-muted">
            <School className="h-4 w-4 text-primary" />
            <span>
              {inscription.classe
                ? `${inscription.classe.nom} (${inscription.classe.code})`
                : "Aucune classe assignee"}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-muted">
            <UserCheck className="h-4 w-4 text-primary" />
            <span>Statut : {inscription.statut ?? "PENDING"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}