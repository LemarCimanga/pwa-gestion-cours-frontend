import { z } from "zod";
import { apiFetch } from "@/lib/api/client";

const participantSchema = z.object({
  id: z.string().optional(),
  nom: z.string().optional(),
  postNom: z.string().optional(),
  prenom: z.string().optional(),
  matricule: z.string().optional(),
  email: z.string().optional(),
  role: z.string().optional(),
});

const messageItemSchema = z.object({
  id: z.string(),
  threadId: z.string().optional(),
  inscriptionId: z.string().optional(),
  sujet: z.string().nullable().optional(),
  contenu: z.string(),
  createdAt: z.string(),
  lu: z.boolean().optional(),
  expediteurEstAdmin: z.boolean().optional(),
  expediteur: participantSchema.optional(),
  destinataire: participantSchema.optional(),
  etudiant: participantSchema.optional(),
  classe: z
    .object({
      id: z.string(),
      code: z.string().optional(),
      nom: z.string(),
    })
    .nullable()
    .optional(),
});

const messagesListResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(messageItemSchema),
});

const adminInscriptionRowSchema = z.object({
  id: z.string(),
  classeId: z.string().optional(),
  statut: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  etudiant: z
    .object({
      id: z.string().optional(),
      nom: z.string().optional(),
      postNom: z.string().optional(),
      prenom: z.string().optional(),
      matricule: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
  classe: z
    .object({
      id: z.string(),
      code: z.string().optional(),
      nom: z.string().optional(),
    })
    .optional(),
});

const adminStudentsResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(adminInscriptionRowSchema),
});

export type PersonalMessage = z.infer<typeof messageItemSchema>;

export interface ClassRosterStudent {
  inscriptionId: string;
  etudiantId?: string;
  classeId?: string;
  nom?: string;
  postNom?: string;
  prenom?: string;
  matricule?: string;
  email?: string;
}

export function formatFullName(person?: {
  nom?: string;
  postNom?: string;
  prenom?: string;
  email?: string;
  matricule?: string;
}): string {
  if (!person) return "Utilisateur";
  const parts = [person.nom, person.postNom, person.prenom]
    .map((p) => p?.trim())
    .filter(Boolean);
  const full = parts.join(" ");
  if (full) {
    return person.matricule ? `${full} (${person.matricule})` : full;
  }
  return person.email ?? person.matricule ?? "Utilisateur";
}

export function countUnreadStudentMessages(messages: PersonalMessage[]): number {
  return messages.filter((m) => m.expediteurEstAdmin === true && m.lu === false)
    .length;
}

export async function fetchStudentMessagesHistory(): Promise<PersonalMessage[]> {
  const raw = await apiFetch<unknown>("/student/messages").catch(() => ({
    data: [],
  }));
  const parsed = messagesListResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export async function fetchInboxMessages(
  scope: "admin" | "student",
): Promise<PersonalMessage[]> {
  if (scope === "student") {
    const all = await fetchStudentMessagesHistory();
    return all.filter((m) => m.expediteurEstAdmin !== false);
  }
  const raw = await apiFetch<unknown>("/admin/communications/individual").catch(
    () => ({ data: [] }),
  );
  const parsed = messagesListResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export async function fetchSentMessages(
  scope: "admin" | "student",
): Promise<PersonalMessage[]> {
  if (scope === "student") {
    const all = await fetchStudentMessagesHistory();
    return all.filter((m) => m.expediteurEstAdmin === false);
  }
  const raw = await apiFetch<unknown>("/admin/communications/individual").catch(
    () => ({ data: [] }),
  );
  const parsed = messagesListResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export async function fetchClassRosterStudents(
  classeId: string,
): Promise<ClassRosterStudent[]> {
  if (!classeId) return [];
  const raw = await apiFetch<unknown>("/admin/students").catch(() => ({
    data: [],
  }));
  const parsed = adminStudentsResponseSchema.safeParse(raw);
  if (!parsed.success) return [];

  return parsed.data.data
    .filter((row) => {
      const rowClasseId = row.classeId ?? row.classe?.id;
      return rowClasseId === classeId;
    })
    .map((row) => ({
      inscriptionId: row.id,
      etudiantId: row.etudiant?.id,
      classeId: row.classeId ?? row.classe?.id,
      nom: row.etudiant?.nom,
      postNom: row.etudiant?.postNom,
      prenom: row.etudiant?.prenom,
      matricule: row.etudiant?.matricule,
      email: row.etudiant?.email,
    }));
}

export interface SendPersonalMessagePayload {
  inscriptionId?: string;
  sujet: string;
  contenu: string;
}

export async function sendPersonalMessage(
  scope: "admin" | "student",
  payload: SendPersonalMessagePayload,
): Promise<void> {
  if (scope === "admin") {
    if (!payload.inscriptionId) {
      throw new Error("L'identifiant d'inscription de l'étudiant est requis.");
    }
    await apiFetch<unknown>("/admin/communications/individual", {
      method: "POST",
      body: {
        inscriptionId: payload.inscriptionId,
        sujet: payload.sujet,
        contenu: payload.contenu,
      },
    });
    return;
  }

  await apiFetch<unknown>("/student/messages", {
    method: "POST",
    body: {
      sujet: payload.sujet,
      contenu: payload.contenu,
    },
  });
}