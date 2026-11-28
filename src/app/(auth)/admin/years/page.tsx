import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { YearsTable } from "@/components/admin/YearsTable";
import { fetchAdminYears } from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Années académiques",
};

export default async function AdminYearsPage() {
  const years = await fetchAdminYears().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Années académiques"
        description="Consultez les années académiques et procédez à la clôture avec confirmation."
      />

      <YearsTable years={years} />
    </div>
  );
}