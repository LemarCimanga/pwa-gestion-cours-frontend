
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { StudentsTable } from "@/components/admin/StudentsTable";
import { fetchAdminStudents } from "@/lib/api/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Etudiants",
};

export default async function AdminStudentsPage() {
  const students = await fetchAdminStudents().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Etudiants"
        description="Gerez les inscriptions et les comptes etudiants."
      />
      <StudentsTable students={students} />
    </div>
  );
}
