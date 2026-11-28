import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { AttendanceManager } from "@/components/admin/AttendanceManager";
import {
  fetchAdminAttendances,
  fetchAdminCourses,
  fetchAdminStudents,
} from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Presences",
};

export default async function AdminAttendancesPage() {
  const [sessions, courses, students] = await Promise.all([
    fetchAdminAttendances().catch(() => []),
    fetchAdminCourses().catch(() => []),
    fetchAdminStudents().catch(() => []),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Presences"
        description="Creez une seance, faites l'appel et exportez la fiche en PDF."
      />
      <AttendanceManager
        sessions={sessions}
        courses={courses}
        students={students}
      />
    </div>
  );
}