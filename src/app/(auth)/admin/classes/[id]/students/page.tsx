import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { ClassStudentsManager } from "@/components/admin/ClassStudentsManager";
import {
  fetchAdminClasseDetail,
  fetchAdminStudents,
} from "@/lib/api/admin";
import { ROUTES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Etudiants de la classe",
};

interface ClassStudentsPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminClassStudentsPage({
  params,
}: ClassStudentsPageProps) {
  const { id } = await params;

  const [classe, allStudents] = await Promise.all([
    fetchAdminClasseDetail(id).catch(() => null),
    fetchAdminStudents().catch(() => []),
  ]);

  const classStudents = allStudents.filter((s) => s.classe?.id === id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted">
        <Link
          href={`${ROUTES.ADMIN.CLASSES}/${id}`}
          className="inline-flex items-center gap-1.5 hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour au detail de la classe
        </Link>
      </div>

      <PageHeader
        title={
          classe
            ? `Etudiants — ${classe.nom} (${classe.code})`
            : "Etudiants de la classe"
        }
        description="Consultez les etudiants de cette classe, leur statut, et gerez l'approbation, la desactivation ou la suppression."
      />

      <ClassStudentsManager classeId={id} initialStudents={classStudents} />
    </div>
  );
}