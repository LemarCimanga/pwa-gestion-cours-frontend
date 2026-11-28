import Link from "next/link";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { GlobalCommunicationForm } from "@/components/admin/GlobalCommunicationForm";
import { fetchAdminClasses } from "@/lib/api/admin";

export const metadata: Metadata = {
  title: "Communiqué global",
};

export default async function AdminGlobalCommunicationPage() {
  const classes = await fetchAdminClasses().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communiqué global"
        description="Choisissez la classe concernée pour diffuser un communiqué à ses étudiants."
        action={
          <Link href="/admin/communications/individual">
            <Button type="button" variant="outline">
              Message individuel
            </Button>
          </Link>
        }
      />

      <GlobalCommunicationForm classes={classes} />
    </div>
  );
}