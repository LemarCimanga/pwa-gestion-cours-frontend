import { z } from "zod";
import { apiFetch } from "@/lib/api/client";

const tpItemSchema = z.object({
  id: z.string(),
  titre: z.string(),
  consigne: z.string().nullable().optional(),
  dateLimite: z.string().nullable().optional(),
  statut: z.string().optional(),
  coursId: z.string().optional(),
  soumissionsCount: z.number().optional(),
});

const tpListResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(tpItemSchema),
});

const quizQuestionSchema = z.object({
  id: z.string().optional(),
  enonce: z.string(),
  options: z.array(z.string()),
  bonneReponseIndex: z.number().int().min(0),
});

const quizItemSchema = z.object({
  id: z.string(),
  titre: z.string(),
  description: z.string().nullable().optional(),
  dureeMinutes: z.number().nullable().optional(),
  actif: z.boolean().optional(),
  coursId: z.string().optional(),
  questions: z.array(quizQuestionSchema).optional(),
});

const quizListResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(quizItemSchema),
});

export type AdminTpItem = z.infer<typeof tpItemSchema>;
export type AdminQuizQuestion = z.infer<typeof quizQuestionSchema>;
export type AdminQuizItem = z.infer<typeof quizItemSchema>;

export async function fetchAdminCourseTps(
  courseId: string,
): Promise<AdminTpItem[]> {
  const raw = await apiFetch<unknown>(`/admin/courses/${courseId}/tps`).catch(
    () => ({ data: [] }),
  );
  const parsed = tpListResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export interface CreateAdminTpInput {
  titre: string;
  consigne?: string;
  dateLimite?: string;
}

export async function createAdminTp(
  courseId: string,
  input: CreateAdminTpInput,
): Promise<void> {
  await apiFetch<unknown>(`/admin/courses/${courseId}/tps`, {
    method: "POST",
    body: input,
  });
}

export async function fetchAdminCourseQuizzes(
  courseId: string,
): Promise<AdminQuizItem[]> {
  const raw = await apiFetch<unknown>(
    `/admin/courses/${courseId}/quizzes`,
  ).catch(() => ({ data: [] }));
  const parsed = quizListResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export interface CreateAdminQuizInput {
  titre: string;
  description?: string;
  dureeMinutes?: number;
  questions: Array<{
    enonce: string;
    options: string[];
    bonneReponseIndex: number;
  }>;
}

export async function createAdminQuiz(
  courseId: string,
  input: CreateAdminQuizInput,
): Promise<void> {
  await apiFetch<unknown>(`/admin/courses/${courseId}/quizzes`, {
    method: "POST",
    body: input,
  });
}