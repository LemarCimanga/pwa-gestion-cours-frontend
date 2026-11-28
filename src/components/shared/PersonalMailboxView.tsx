"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Inbox,
  Loader2,
  MailOpen,
  Send,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  fetchClassRosterStudents,
  formatFullName,
  sendPersonalMessage,
  type ClassRosterStudent,
  type PersonalMessage,
} from "@/lib/api/messages";
import type { AdminClasse } from "@/lib/api/admin";

interface PersonalMailboxViewProps {
  scope: "admin" | "student";
  classes?: AdminClasse[];
  inbox: PersonalMessage[];
  sent: PersonalMessage[];
}

export function PersonalMailboxView({
  scope,
  classes = [],
  inbox,
  sent,
}: PersonalMailboxViewProps) {
  const router = useRouter();

  const [selectedClasseId, setSelectedClasseId] = useState<string>(
    classes[0]?.id ?? "",
  );
  const [students, setStudents] = useState<ClassRosterStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [selectedInscriptionId, setSelectedInscriptionId] = useState<string>("");

  const [sujet, setSujet] = useState("");
  const [contenu, setContenu] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (scope !== "admin" || !selectedClasseId) {
      setStudents([]);
      setSelectedInscriptionId("");
      return;
    }

    let active = true;
    setLoadingStudents(true);
    fetchClassRosterStudents(selectedClasseId)
      .then((list) => {
        if (!active) return;
        setStudents(list);
        setSelectedInscriptionId(list[0]?.inscriptionId ?? "");
      })
      .finally(() => {
        if (active) setLoadingStudents(false);
      });

    return () => {
      active = false;
    };
  }, [scope, selectedClasseId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scope === "admin" && !selectedInscriptionId) {
      toast.error("Veuillez sélectionner une classe puis un étudiant.");
      return;
    }
    if (!sujet.trim() || !contenu.trim()) {
      toast.error("Veuillez renseigner le sujet et le contenu du message.");
      return;
    }

    setSending(true);
    try {
      await sendPersonalMessage(scope, {
        inscriptionId: scope === "admin" ? selectedInscriptionId : undefined,
        sujet: sujet.trim(),
        contenu: contenu.trim(),
      });
      toast.success("Message personnel envoyé.");
      setSujet("");
      setContenu("");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de l'envoi du message.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-primary" />
              {scope === "admin"
                ? "Nouveau message à un étudiant"
                : "Écrire au Professeur / Staff"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSend} className="space-y-4">
              {scope === "admin" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="msg-classe">Classe</Label>
                    <Select
                      id="msg-classe"
                      value={selectedClasseId}
                      onChange={(e) => setSelectedClasseId(e.target.value)}
                    >
                      <option value="" disabled>
                        Sélectionnez une classe
                      </option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.nom}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="msg-student">
                      Étudiant (Nom complet)
                    </Label>
                    <Select
                      id="msg-student"
                      value={selectedInscriptionId}
                      disabled={loadingStudents || students.length === 0}
                      onChange={(e) => setSelectedInscriptionId(e.target.value)}
                    >
                      {loadingStudents ? (
                        <option value="">Chargement des étudiants...</option>
                      ) : students.length === 0 ? (
                        <option value="">Aucun étudiant dans cette classe</option>
                      ) : (
                        students.map((st) => (
                          <option
                            key={st.inscriptionId}
                            value={st.inscriptionId}
                          >
                            {formatFullName(st)}
                          </option>
                        ))
                      )}
                    </Select>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="msg-sujet">Objet</Label>
                <Input
                  id="msg-sujet"
                  placeholder="Ex. Suivi TP / Justification / Question"
                  value={sujet}
                  onChange={(e) => setSujet(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="msg-contenu">Message</Label>
                <textarea
                  id="msg-contenu"
                  rows={4}
                  placeholder="Rédigez votre message personnel..."
                  className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                  value={contenu}
                  onChange={(e) => setContenu(e.target.value)}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={
                    sending || (scope === "admin" && !selectedInscriptionId)
                  }
                >
                  {sending && (
                    <Loader2
                      aria-hidden="true"
                      className="mr-2 h-4 w-4 animate-spin"
                    />
                  )}
                  <Send className="mr-2 h-4 w-4" />
                  Envoyer
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-7">
        <Tabs defaultValue="inbox" className="space-y-4">
          <TabsList>
            <TabsTrigger value="inbox">
              <Inbox className="mr-1.5 h-4 w-4" />
              Boîte de réception ({inbox.length})
            </TabsTrigger>
            <TabsTrigger value="sent">
              <MailOpen className="mr-1.5 h-4 w-4" />
              Boîte d&apos;envoi ({sent.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inbox" className="space-y-3">
            {inbox.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Boîte de réception vide"
                description="Les messages personnels reçus apparaîtront ici."
              />
            ) : (
              inbox.map((msg) => (
                <Card key={msg.id}>
                  <CardContent className="space-y-2 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">
                          {msg.sujet || "Message personnel"}
                        </p>
                        <p className="text-xs text-muted">
                          De : {formatFullName(msg.expediteur)}
                          {msg.classe?.nom ? ` • ${msg.classe.nom}` : ""}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-muted">
                        {msg.createdAt}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-line">
                      {msg.contenu}
                    </p>
                    {msg.lu === false && (
                      <Badge variant="primary">Nouveau</Badge>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="sent" className="space-y-3">
            {sent.length === 0 ? (
              <EmptyState
                icon={MailOpen}
                title="Boîte d'envoi vide"
                description="Les messages personnels que vous avez envoyés apparaîtront ici."
              />
            ) : (
              sent.map((msg) => (
                <Card key={msg.id}>
                  <CardContent className="space-y-2 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">
                          {msg.sujet || "Message personnel"}
                        </p>
                        <p className="text-xs text-muted">
                          À : {formatFullName(msg.destinataire)}
                          {msg.classe?.nom ? ` • ${msg.classe.nom}` : ""}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-muted">
                        {msg.createdAt}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-line">
                      {msg.contenu}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}