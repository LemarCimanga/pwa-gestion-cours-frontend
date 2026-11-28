import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Mail,
  Phone,
  School,
} from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { InfoCard } from "@/components/shared/InfoCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { fetchAdminStudents } from "@/lib/api/admin";
import { INSCRIPTION_STATUS, ROUTES } from "@/lib/constants";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: "Detail etudiant",
};

// TODO: replace with fetchStudentById when backend exposes GET /students/:id
export default async function StudentDetailPage({ params }: PageProps) {
  const { id } = await params;

  const all = await fetchAdminStudents().catch(() => []);
  const inscription = all.find((s) => s.id === id);

  if (!inscription) notFound();

  const e = inscription.etudiant;
  const fullName = e
    ? [e.nom, e.postNom, e.prenom].filter(Boolean).join(" ").trim()
    : "Inconnu";

  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.ADMIN.STUDENTS}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-fast hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux etudiants
      </Link>

      <PageHeader
        title={fullName}
        description={
          e?.matricule ? `Matricule ${e.matricule}` : "Etudiant sans matricule"
        }
        action={<StatusBadge statut={inscription.statut} />}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard icon={Mail} label="Email" value={e?.email ?? "-"} />
        <InfoCard icon={Phone} label="Telephone" value={e?.telephone ?? "-"} />
        <InfoCard
          icon={School}
          label="Classe"
          value={inscription.classe?.nom ?? "-"}
        />
        <InfoCard
          icon={ClipboardCheck}
          label="Statut"
          value={
            inscription.statut === INSCRIPTION_STATUS.APPROVED
              ? "Approuve"
              : inscription.statut === INSCRIPTION_STATUS.PENDING
                ? "En attente"
                : "Rejete"
          }
        />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Historique
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              Presences
            </div>
            <p className="mt-2 text-sm text-muted">
              L&apos;historique des presences sera affiche ici.
            </p>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              Cotes
            </div>
            <p className="mt-2 text-sm text-muted">
              Les cotes de l&apos;etudiant seront affichees ici.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}