import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { CoursesTable } from "@/components/admin/CoursesTable";
import { CreateCourseButton } from "@/components/admin/CreateCourseButton";
import { fetchAdminClasses, fetchAdminCourses } from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Cours",
};

export default async function AdminCoursesPage() {
  const [courses, classes] = await Promise.all([
    fetchAdminCourses().catch(() => []),
    fetchAdminClasses().catch(() => []),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cours"
        description="Gerez le catalogue des cours par classe."
        action={<CreateCourseButton classes={classes} />}
      />

      <CoursesTable courses={courses} />
    </div>
  );
}