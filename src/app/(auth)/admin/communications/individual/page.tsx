import Link from "next/link";
import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { PersonalMailboxView } from "@/components/shared/PersonalMailboxView";
import { fetchAdminClasses } from "@/lib/api/admin";
import { fetchInboxMessages, fetchSentMessages } from "@/lib/api/messages";

export const metadata: Metadata = {
  title: "Messages personnels — Admin",
};

export default async function AdminIndividualCommunicationPage() {
  const [classes, inbox, sent] = await Promise.all([
    fetchAdminClasses().catch(() => []),
    fetchInboxMessages("admin"),
    fetchSentMessages("admin"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages personnels"
        description="Choisissez une classe puis l'étudiant concerné, et consultez vos boîtes de réception et d'envoi."
        action={
          <Link href="/admin/communications/global">
            <Button type="button" variant="outline">
              Communiqué global
            </Button>
          </Link>
        }
      />

      <PersonalMailboxView
        scope="admin"
        classes={classes}
        inbox={inbox}
        sent={sent}
      />
    </div>
  );
}