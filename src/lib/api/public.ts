import { z } from "zod";

import { apiFetch } from "@/lib/api/client";

// ---------- Classes ----------

const classeSchema = z.object({
  id: z.string(),
  nom: z.string(),
  code: z.string(),
  anneeAcademiqueId: z.string(),
});

const classesResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(classeSchema),
});

export type Classe = z.infer<typeof classeSchema>;

export async function fetchClasses(): Promise<Classe[]> {
  const raw = await apiFetch<unknown>("/public/classes", {
    skipAuthRefresh: true,
  });
  const parsed = classesResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Annees academiques ----------

const yearSchema = z.object({
  id: z.string(),
  libelle: z.string(),
});

const yearsResponseSchema = z.object({
  success: z.boolean(),
  data: z.array(yearSchema),
});

export type AcademicYear = z.infer<typeof yearSchema>;

export async function fetchYears(): Promise<AcademicYear[]> {
  const raw = await apiFetch<unknown>("/public/years", {
    skipAuthRefresh: true,
  });
  const parsed = yearsResponseSchema.parse(raw);
  return parsed.data;
}