import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { SchedulesTable } from "@/components/admin/SchedulesTable";
import { CreateScheduleButton } from "@/components/admin/CreateScheduleButton";
import {
  fetchAdminCourses,
  fetchAdminRooms,
  fetchAdminSchedules,
} from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Horaires",
};

export default async function AdminSchedulesPage() {
  const [schedules, courses, rooms] = await Promise.all([
    fetchAdminSchedules().catch(() => []),
    fetchAdminCourses().catch(() => []),
    fetchAdminRooms().catch(() => []),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Horaires"
        description="Planifiez les cours dans les salles. Les conflits sont detectes automatiquement."
        action={
          <CreateScheduleButton courses={courses} rooms={rooms} />
        }
      />

      <SchedulesTable schedules={schedules} />
    </div>
  );
}