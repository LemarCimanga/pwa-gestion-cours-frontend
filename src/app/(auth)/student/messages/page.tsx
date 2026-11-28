import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/PageHeader";
import { PersonalMailboxView } from "@/components/shared/PersonalMailboxView";
import { fetchInboxMessages, fetchSentMessages } from "@/lib/api/messages";

export const metadata: Metadata = {
  title: "Mes messages personnels",
};

export default async function StudentMessagesPage() {
  const [inbox, sent] = await Promise.all([
    fetchInboxMessages("student"),
    fetchSentMessages("student"),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages personnels"
        description="Échangez directement avec vos professeurs et le staff, et consultez votre boîte de réception et d'envoi."
      />

      <PersonalMailboxView scope="student" inbox={inbox} sent={sent} />
    </div>
  );
}