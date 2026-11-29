
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { RoomsTable } from "@/components/admin/RoomsTable";
import { fetchAdminRooms } from "@/lib/api/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Salles",
};

export default async function AdminRoomsPage() {
  const rooms = await fetchAdminRooms().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salles"
        description="Gerez les salles physiques et auditoires."
      />

      <RoomsTable rooms={rooms} />
    </div>
  );
}
