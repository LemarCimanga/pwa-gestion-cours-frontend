import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  fetchInboxMessages,
  fetchSentMessages,
  formatFullName,
} from "@/lib/api/messages";

export const metadata: Metadata = {
  title: "Discussion personnelle",
};

interface StudentThreadPageProps {
  params: Promise<{ threadId: string }>;
}

export default async function StudentMessageThreadPage({
  params,
}: StudentThreadPageProps) {
  const { threadId } = await params;

  const [inbox, sent] = await Promise.all([
    fetchInboxMessages("student"),
    fetchSentMessages("student"),
  ]);

  const threadMessages = [...inbox, ...sent]
    .filter((m) => m.id === threadId || m.threadId === threadId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fil de discussion personnel"
        description={`Fil #${threadId}`}
        action={
          <Link href="/student/messages">
            <Button type="button" variant="outline">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Retour aux messages
            </Button>
          </Link>
        }
      />

      <div className="space-y-3">
        {threadMessages.map((msg) => (
          <Card key={msg.id}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm">
                <span>{formatFullName(msg.expediteur)}</span>
                <span className="font-mono text-xs font-normal text-muted">
                  {msg.createdAt}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-line">{msg.contenu}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}