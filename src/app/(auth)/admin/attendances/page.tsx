import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { AttendanceManager } from "@/components/admin/AttendanceManager";
import {
  fetchAdminAttendances,
  fetchAdminCourses,
  fetchAdminStudents,
  type AdminAttendanceSession,
  type AdminCourse,
  type Inscription,
} from "@/lib/api/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Presences",
};

export default async function AdminAttendancesPage() {
  const [sessions, courses, students] = await Promise.all([
    fetchAdminAttendances().catch(() => [] as AdminAttendanceSession[]),
    fetchAdminCourses().catch(() => [] as AdminCourse[]),
    fetchAdminStudents().catch(() => [] as Inscription[]),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Presences"
        description="Creez une seance par cours, faites l'appel et telechargez la fiche en PDF."
      />
      <AttendanceManager
        sessions={sessions}
        courses={courses}
        students={students}
      />
    </div>
  );
}