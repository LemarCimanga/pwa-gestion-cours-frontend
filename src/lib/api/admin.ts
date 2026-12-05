import { z } from "zod";

import { apiFetch, apiFetchBlob } from "@/lib/api/client";

// ---------- Helpers ----------

function normalizeListPayload(raw: unknown): { data: unknown[] } {
  if (Array.isArray(raw)) {
    return { data: raw };
  }
  if (raw && typeof raw === "object" && "data" in raw) {
    const obj = raw as { data?: unknown };
    if (Array.isArray(obj.data)) {
      return { data: obj.data };
    }
    if (obj.data && typeof obj.data === "object" && "items" in obj.data) {
      const nested = obj.data as { items?: unknown };
      if (Array.isArray(nested.items)) {
        return { data: nested.items };
      }
    }
  }
  return { data: [] };
}

function parseListWithSchema<T>(
  schema: z.ZodType<{ success?: boolean | null; data: T[] }>,
  raw: unknown,
  label: string,
): T[] {
  const normalized = normalizeListPayload(raw);
  const result = schema.safeParse(normalized);
  if (!result.success) {
    console.error(
      `[admin.ts] Validation Zod echouee sur ${label}:`,
      result.error.flatten(),
      "Payload brut:",
      raw,
    );
    return [];
  }
  return result.data.data;
}

// ---------- Schemas ----------

export const STATUT_INSCRIPTION = [
  "EN_ATTENTE",
  "VALIDEE",
  "REJETEE",
  "BLOQUEE",
] as const;

export type StatutInscription = (typeof STATUT_INSCRIPTION)[number];

const classeSchema = z.object({
  id: z.string(),
  nom: z.string(),
  code: z.string(),
  anneeAcademiqueId: z.string().nullable().optional(),
  anneeAcademique: z
    .object({
      id: z.string().nullable().optional(),
      libelle: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  _count: z
    .object({
      inscriptions: z.number().nullable().optional(),
      cours: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
});

const classeDetailSchema = classeSchema.extend({
  cours: z
    .array(
      z.object({
        id: z.string(),
        titre: z.string(),
        code: z.string().nullable().optional(),
        description: z.string().nullable().optional(),
        volumeHoraire: z.number().nullable().optional(),
        isActive: z.boolean().nullable().optional(),
        classeId: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
  horaires: z
    .array(
      z.object({
        id: z.string(),
        jourSemaine: z.number(),
        heureDebut: z.string(),
        heureFin: z.string(),
        cours: z
          .object({
            id: z.string().nullable().optional(),
            titre: z.string(),
            code: z.string().nullable().optional(),
            classeId: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
        salle: z
          .object({
            id: z.string(),
            nom: z.string(),
          })
          .nullable()
          .optional(),
      }),
    )
    .nullable()
    .optional(),
});

const classesResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(classeSchema),
});

const classeDetailResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: classeDetailSchema,
});

const classeResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: classeSchema,
});

const inscriptionSchema = z.object({
  id: z.string(),
  statut: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  classeId: z.string().nullable().optional(),
  etudiant: z
    .object({
      nom: z.string().nullable().optional(),
      postNom: z.string().nullable().optional(),
      prenom: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      telephone: z.string().nullable().optional(),
      matricule: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  classe: z
    .object({
      id: z.string(),
      nom: z.string(),
      code: z.string(),
    })
    .nullable()
    .optional(),
});

const studentsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(inscriptionSchema),
});

const coursSchema = z.object({
  id: z.string(),
  titre: z.string(),
  code: z.string(),
  description: z.string().nullable().optional(),
  volumeHoraire: z.number().nullable().optional(),
  isActive: z.boolean().nullable().optional(),
  classeId: z.string().nullable().optional(),
  classe: z
    .object({
      id: z.string(),
      nom: z.string(),
    })
    .nullable()
    .optional(),
});

const coursesResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(coursSchema),
});

const courseResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: coursSchema,
});

const roomSchema = z.object({
  id: z.string(),
  nom: z.string(),
  capacite: z.number().nullable().optional(),
});

const roomsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(roomSchema),
});

const roomResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: roomSchema,
});

const scheduleSchema = z.object({
  id: z.string(),
  jourSemaine: z.number(),
  heureDebut: z.string(),
  heureFin: z.string(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
      code: z.string(),
      classeId: z.string().nullable().optional(),
      classe: z
        .object({
          id: z.string(),
          nom: z.string(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  salle: z
    .object({
      id: z.string(),
      nom: z.string(),
    })
    .nullable()
    .optional(),
});

const schedulesResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(scheduleSchema),
});

const scheduleResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: scheduleSchema,
});

const studentGradeRowSchema = z.object({
  inscriptionId: z.string(),
  matricule: z.string().nullable().optional(),
  nom: z.string(),
  prenom: z.string().nullable().optional(),
  valeur: z.number().nullable().optional(),
  commentaire: z.string().nullable().optional(),
  isVisibleToStudent: z.boolean().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

const gradeEvaluationSchema = z.object({
  id: z.string(),
  titre: z.string(),
  type: z.string().nullable().optional(),
  bareme: z.number().nullable().optional(),
  maxPoints: z.number().nullable().optional(),
  coursId: z.string().nullable().optional(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
      code: z.string(),
      classe: z
        .object({
          id: z.string(),
          nom: z.string(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
  visibilityDurationHours: z.number().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  notes: z.array(studentGradeRowSchema).nullable().optional(),
});

const gradeEvaluationsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(gradeEvaluationSchema),
});

const gradeEvaluationResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: gradeEvaluationSchema,
});

const attendanceSessionSchema = z.object({
  id: z.string(),
  dateSeance: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  theme: z.string().nullable().optional(),
  sujet: z.string().nullable().optional(),
  coursId: z.string().nullable().optional(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
      code: z.string(),
    })
    .nullable()
    .optional(),
});

const attendanceSessionsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(attendanceSessionSchema),
});

const attendanceSessionResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: attendanceSessionSchema,
});

// ---------- Types ----------

export type AdminClasse = z.infer<typeof classeSchema>;
export type AdminClasseDetail = z.infer<typeof classeDetailSchema>;
export type Inscription = z.infer<typeof inscriptionSchema>;
export type AdminCourse = z.infer<typeof coursSchema>;
export type AdminRoom = z.infer<typeof roomSchema>;
export type AdminSchedule = z.infer<typeof scheduleSchema>;
export type AdminStudentGradeRow = z.infer<typeof studentGradeRowSchema>;
export type AdminGradeEvaluation = z.infer<typeof gradeEvaluationSchema>;
export type AdminAttendanceSession = z.infer<typeof attendanceSessionSchema>;

// ---------- Classes ----------

export async function fetchAdminClasses(): Promise<AdminClasse[]> {
  const raw = await apiFetch<unknown>("/admin/classes");
  return parseListWithSchema(classesResponseSchema, raw, "fetchAdminClasses");
}

export async function fetchAdminClasseDetail(
  id: string,
): Promise<AdminClasseDetail> {
  const safeId = encodeURIComponent(id);
  const raw = await apiFetch<unknown>(`/admin/classes/${safeId}`);

  const normalized =
    raw && typeof raw === "object" && "data" in raw
      ? raw
      : raw && typeof raw === "object" && "classe" in raw
        ? { data: (raw as { classe: unknown }).classe }
        : { data: raw };

  const parsed = classeDetailResponseSchema.safeParse(normalized);
  if (!parsed.success) {
    console.error(
      "[admin.ts] Validation Zod echouee sur fetchAdminClasseDetail:",
      parsed.error.flatten(),
      "Payload brut:",
      raw,
    );
    throw new Error("Format de reponse invalide pour le detail de la classe.");
  }
  return parsed.data.data;
}

export interface CreateClasseInput {
  nom: string;
  code: string;
  anneeAcademiqueId: string;
}

export async function createAdminClasse(
  input: CreateClasseInput,
): Promise<AdminClasse> {
  const raw = await apiFetch<unknown>("/admin/classes", {
    method: "POST",
    body: input,
  });
  const parsed = classeResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Students (per class via /admin/students) ----------

export async function fetchAdminStudents(): Promise<Inscription[]> {
  const raw = await apiFetch<unknown>("/admin/students");
  return parseListWithSchema(studentsResponseSchema, raw, "fetchAdminStudents");
}

export async function fetchAdminStudentsByClasse(
  classeId: string,
): Promise<Inscription[]> {
  const all = await fetchAdminStudents();
  return all.filter((item) => (item.classe?.id ?? item.classeId) === classeId);
}

export async function approveStudent(id: string): Promise<void> {
  await apiFetch<unknown>(`/admin/students/${encodeURIComponent(id)}/approve`, {
    method: "POST",
  });
}

export async function rejectStudent(id: string): Promise<void> {
  await apiFetch<unknown>(`/admin/students/${encodeURIComponent(id)}/reject`, {
    method: "POST",
  });
}

export async function resetStudentPassword(id: string): Promise<void> {
  await apiFetch<unknown>(
    `/admin/students/${encodeURIComponent(id)}/reset-password`,
    {
      method: "POST",
    },
  );
}

export async function toggleStudentActive(
  id: string,
  statutOrActive: "VALIDEE" | "BLOQUEE" | boolean = "VALIDEE",
): Promise<void> {
  const statut =
    typeof statutOrActive === "boolean"
      ? statutOrActive
        ? "VALIDEE"
        : "BLOQUEE"
      : statutOrActive;

  await apiFetch<unknown>(`/admin/students/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: { statut },
  });
}

export async function deleteAdminStudent(id: string): Promise<void> {
  await apiFetch<unknown>(`/admin/students/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------- Courses ----------

export async function fetchAdminCourses(): Promise<AdminCourse[]> {
  const raw = await apiFetch<unknown>("/admin/courses");
  return parseListWithSchema(coursesResponseSchema, raw, "fetchAdminCourses");
}

export async function toggleAdminCourse(
  id: string,
  isActive: boolean,
): Promise<void> {
  await apiFetch<unknown>(`/admin/courses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { isActive },
  });
}

export interface CreateCourseInput {
  titre: string;
  code: string;
  description?: string;
  volumeHoraire?: number;
  classeId: string;
}

export async function createAdminCourse(
  input: CreateCourseInput,
): Promise<AdminCourse> {
  const payload = {
    titre: input.titre.trim(),
    code: input.code.trim(),
    description: input.description?.trim() || undefined,
    volumeHoraire: input.volumeHoraire ?? 0,
    classeId: input.classeId,
  };
  const raw = await apiFetch<unknown>("/admin/courses", {
    method: "POST",
    body: payload,
  });
  const parsed = courseResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Rooms ----------

export async function fetchAdminRooms(): Promise<AdminRoom[]> {
  const raw = await apiFetch<unknown>("/admin/rooms");
  return parseListWithSchema(roomsResponseSchema, raw, "fetchAdminRooms");
}

export interface CreateRoomInput {
  nom: string;
  capacite: number;
}

export async function createAdminRoom(
  input: CreateRoomInput,
): Promise<AdminRoom> {
  const raw = await apiFetch<unknown>("/admin/rooms", {
    method: "POST",
    body: input,
  });
  const parsed = roomResponseSchema.parse(raw);
  return parsed.data;
}

export async function deleteAdminRoom(id: string): Promise<void> {
  await apiFetch<unknown>(`/admin/rooms/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------- Schedules (salleId obligatoire, 409 en cas de conflit) ----------

export async function fetchAdminSchedules(): Promise<AdminSchedule[]> {
  const raw = await apiFetch<unknown>("/admin/schedules");
  return parseListWithSchema(schedulesResponseSchema, raw, "fetchAdminSchedules");
}

export interface CreateScheduleInput {
  coursId: string;
  salleId: string;
  jourSemaine: number;
  heureDebut: string;
  heureFin: string;
}

export async function createAdminSchedule(
  input: CreateScheduleInput,
): Promise<AdminSchedule> {
  const raw = await apiFetch<unknown>("/admin/schedules", {
    method: "POST",
    body: {
      coursId: input.coursId,
      salleId: input.salleId,
      jourSemaine: input.jourSemaine,
      heureDebut: input.heureDebut,
      heureFin: input.heureFin,
    },
  });
  const parsed = scheduleResponseSchema.parse(raw);
  return parsed.data;
}

export async function deleteAdminSchedule(id: string): Promise<void> {
  await apiFetch<unknown>(`/admin/schedules/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// ---------- Grades (rattaches a coursId) ----------

export interface CreateGradeInput {
  coursId: string;
  titre: string;
  maxPoints?: number;
  bareme?: number;
  type?: string;
  visibilityDurationHours?: number;
}

export interface PublishGradeInput {
  visibilityDurationHours: number;
  cotes: Array<{
    inscriptionId: string;
    valeur: number;
    commentaire?: string;
  }>;
}

export async function fetchAdminGrades(): Promise<AdminGradeEvaluation[]> {
  const raw = await apiFetch<unknown>("/admin/grades");
  return parseListWithSchema(
    gradeEvaluationsResponseSchema,
    raw,
    "fetchAdminGrades",
  );
}

export async function fetchAdminGradeDetail(
  id: string,
): Promise<AdminGradeEvaluation> {
  const raw = await apiFetch<unknown>(
    `/admin/grades/${encodeURIComponent(id)}`,
  );
  const parsed = gradeEvaluationResponseSchema.parse(raw);
  return parsed.data;
}

export async function createAdminGrade(
  input: CreateGradeInput,
): Promise<AdminGradeEvaluation> {
  const maxPts = input.maxPoints ?? input.bareme ?? 20;
  const duration = Math.min(24, Math.max(1, input.visibilityDurationHours ?? 24));
  const raw = await apiFetch<unknown>("/admin/grades", {
    method: "POST",
    body: {
      titre: input.titre,
      maxPoints: maxPts,
      bareme: maxPts,
      type: input.type,
      coursId: input.coursId,
      visibilityDurationHours: duration,
    },
  });
  const parsed = gradeEvaluationResponseSchema.parse(raw);
  return parsed.data;
}

export async function publishGrade(
  evaluationId: string,
  input: PublishGradeInput,
): Promise<void> {
  const duration = Math.min(24, Math.max(1, input.visibilityDurationHours));
  await apiFetch<unknown>(
    `/admin/grades/${encodeURIComponent(evaluationId)}/publish`,
    {
      method: "POST",
      body: {
        visibilityDurationHours: duration,
        cotes: input.cotes,
      },
    },
  );
}

// ---------- Attendances (rattaches a coursId) ----------

export interface CreateAttendanceInput {
  coursId: string;
  dateSeance?: string;
  date?: string;
  theme?: string;
  sujet?: string;
}

export interface MarkAttendanceInput {
  presences: Array<{
    inscriptionId: string;
    statut: "PRESENT" | "LATE" | "ABSENT" | "JUSTIFIED";
    motif?: string;
  }>;
}

export async function fetchAdminAttendances(): Promise<AdminAttendanceSession[]> {
  const raw = await apiFetch<unknown>("/admin/attendances");
  return parseListWithSchema(
    attendanceSessionsResponseSchema,
    raw,
    "fetchAdminAttendances",
  );
}

export async function createAttendance(
  input: CreateAttendanceInput,
): Promise<AdminAttendanceSession> {
  const dateVal = input.dateSeance ?? input.date ?? new Date().toISOString();
  const sujetVal = input.theme ?? input.sujet;
  const raw = await apiFetch<unknown>("/admin/attendances", {
    method: "POST",
    body: {
      coursId: input.coursId,
      dateSeance: dateVal,
      date: dateVal,
      theme: sujetVal,
      sujet: sujetVal,
    },
  });
  const parsed = attendanceSessionResponseSchema.parse(raw);
  return parsed.data;
}

export async function createAdminAttendance(
  input: CreateAttendanceInput,
): Promise<AdminAttendanceSession> {
  return createAttendance(input);
}

export async function markAttendance(
  sessionId: string,
  input: MarkAttendanceInput,
): Promise<void> {
  await apiFetch<unknown>(
    `/admin/attendances/${encodeURIComponent(sessionId)}`,
    {
      method: "POST",
      body: {
        presences: input.presences,
      },
    },
  );
}

export async function markAdminAttendance(
  sessionId: string,
  input: MarkAttendanceInput,
): Promise<void> {
  return markAttendance(sessionId, input);
}

export async function downloadAttendancePdf(sessionId: string): Promise<Blob> {
  return apiFetchBlob(
    `/admin/attendances/${encodeURIComponent(sessionId)}/pdf`,
  );
}

export async function downloadAdminAttendancePdf(
  sessionId: string,
): Promise<Blob> {
  return downloadAttendancePdf(sessionId);
}

// ---------- Communications ----------

export interface SendGlobalCommunicationInput {
  titre: string;
  contenu: string;
  classeId: string;
  anneeAcademiqueId?: string;
}

export interface SendIndividualCommunicationInput {
  inscriptionId: string;
  sujet: string;
  contenu: string;
}

export async function sendGlobalCommunication(
  input: SendGlobalCommunicationInput,
): Promise<void> {
  await apiFetch<unknown>("/admin/communications/global", {
    method: "POST",
    body: input,
  });
}

export async function sendIndividualCommunication(
  input: SendIndividualCommunicationInput,
): Promise<void> {
  await apiFetch<unknown>("/admin/communications/individual", {
    method: "POST",
    body: input,
  });
}

// ---------- Academic Years ----------

const academicYearSchema = z.object({
  id: z.string(),
  libelle: z.string(),
  dateDebut: z.string().nullable().optional(),
  dateFin: z.string().nullable().optional(),
  isActive: z.boolean().nullable().optional(),
  isClosed: z.boolean().nullable().optional(),
  statut: z.string().nullable().optional(),
  _count: z
    .object({
      classes: z.number().nullable().optional(),
      inscriptions: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
});

const academicYearsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(academicYearSchema),
});

export type AdminAcademicYear = z.infer<typeof academicYearSchema>;

export async function fetchAdminYears(): Promise<AdminAcademicYear[]> {
  const raw = await apiFetch<unknown>("/admin/years");
  return parseListWithSchema(
    academicYearsResponseSchema,
    raw,
    "fetchAdminYears",
  );
}

export async function closeYear(yearId: string): Promise<void> {
  await apiFetch<unknown>(`/admin/years/${encodeURIComponent(yearId)}/close`, {
    method: "POST",
  });
}

// ---------- Audit Logs ----------

const auditLogItemSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  action: z.string(),
  acteur: z.string().nullable().optional(),
  actorEmail: z.string().nullable().optional(),
  actorRole: z.string().nullable().optional(),
  cible: z.string().nullable().optional(),
  details: z.string().nullable().optional(),
});

const auditLogsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.union([
    z.array(auditLogItemSchema),
    z.object({
      items: z.array(auditLogItemSchema),
      total: z.number().nullable().optional(),
      page: z.number().nullable().optional(),
      pageSize: z.number().nullable().optional(),
    }),
  ]),
});

export type AdminAuditLog = z.infer<typeof auditLogItemSchema>;

export interface FetchAuditLogsParams {
  compte?: string;
  action?: string;
  date?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogsResult {
  items: AdminAuditLog[];
  total: number;
  page: number;
}

export async function fetchAuditLogs(
  params: FetchAuditLogsParams = {},
): Promise<AuditLogsResult> {
  const search = new URLSearchParams();
  if (params.compte?.trim()) search.set("compte", params.compte.trim());
  if (params.action?.trim()) search.set("action", params.action.trim());
  if (params.date?.trim()) search.set("date", params.date.trim());
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(params.pageSize));

  const query = search.toString();
  const path = query ? `/admin/audit-logs?${query}` : "/admin/audit-logs";
  const raw = await apiFetch<unknown>(path);
  const parsed = auditLogsResponseSchema.parse(raw);

  if (Array.isArray(parsed.data)) {
    return {
      items: parsed.data,
      total: parsed.data.length,
      page: params.page ?? 1,
    };
  }

  return {
    items: parsed.data.items,
    total: parsed.data.total ?? parsed.data.items.length,
    page: parsed.data.page ?? params.page ?? 1,
  };
}

// ---------- TPs & Quizzes (rattaches a coursId) ----------

const adminTpSchema = z.object({
  id: z.string(),
  titre: z.string(),
  description: z.string().nullable().optional(),
  consignes: z.string().nullable().optional(),
  dateLimite: z.string().nullable().optional(),
  ressourceUrl: z.string().nullable().optional(),
  ressourceNomFichier: z.string().nullable().optional(),
  ressourcePdfBase64: z.string().nullable().optional(),
  coursId: z.string().nullable().optional(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
      code: z.string(),
    })
    .nullable()
    .optional(),
  createdAt: z.string().nullable().optional(),
});

const adminTpsResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(adminTpSchema),
});

const adminTpResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: adminTpSchema,
});

const quizQuestionItemSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().min(0),
});

const adminQuizSchema = z.object({
  id: z.string(),
  titre: z.string(),
  description: z.string().nullable().optional(),
  dureeMinutes: z.number().nullable().optional(),
  bareme: z.number().nullable().optional(),
  coursId: z.string().nullable().optional(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
      code: z.string(),
    })
    .nullable()
    .optional(),
  questionsCount: z.number().nullable().optional(),
  createdAt: z.string().nullable().optional(),
});

const adminQuizzesResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: z.array(adminQuizSchema),
});

const adminQuizResponseSchema = z.object({
  success: z.boolean().nullable().optional(),
  data: adminQuizSchema,
});

export type AdminTp = z.infer<typeof adminTpSchema>;
export type AdminQuiz = z.infer<typeof adminQuizSchema>;
export type QuizQuestionDraft = z.infer<typeof quizQuestionItemSchema>;

export interface CreateAdminTpInput {
  coursId: string;
  titre: string;
  consignes?: string;
  description?: string;
  dateLimite?: string;
  ressourceUrl?: string;
  ressourceNomFichier?: string;
  ressourcePdfBase64?: string;
}

export interface CreateAdminQuizInput {
  coursId: string;
  titre: string;
  description?: string;
  dureeMinutes?: number;
  bareme?: number;
  questions: QuizQuestionDraft[];
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Impossible de lire le fichier PDF."));
      }
    };
    reader.onerror = () => reject(new Error("Erreur lors de la lecture du PDF."));
    reader.readAsDataURL(file);
  });
}

export async function fetchAdminTps(): Promise<AdminTp[]> {
  const raw = await apiFetch<unknown>("/admin/tps").catch(() => ({ data: [] }));
  return parseListWithSchema(adminTpsResponseSchema, raw, "fetchAdminTps");
}

export async function createAdminTp(input: CreateAdminTpInput): Promise<AdminTp> {
  const texteConsignes = input.consignes ?? input.description ?? "";
  const raw = await apiFetch<unknown>(
    `/admin/courses/${encodeURIComponent(input.coursId)}/tps`,
    {
      method: "POST",
      body: {
        titre: input.titre,
        consignes: texteConsignes,
        description: input.description ?? texteConsignes,
        dateLimite: input.dateLimite,
        ressourceUrl: input.ressourceUrl,
        ressourceNomFichier: input.ressourceNomFichier,
        ressourcePdfBase64: input.ressourcePdfBase64,
      },
    },
  );
  const parsed = adminTpResponseSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data.data;
  }
  return {
    id: crypto.randomUUID(),
    titre: input.titre,
    consignes: texteConsignes || null,
    description: input.description ?? (texteConsignes || null),
    dateLimite: input.dateLimite ?? null,
    coursId: input.coursId,
  };
}

export async function fetchAdminQuizzes(): Promise<AdminQuiz[]> {
  const raw = await apiFetch<unknown>("/admin/quizzes").catch(() => ({
    data: [],
  }));
  return parseListWithSchema(
    adminQuizzesResponseSchema,
    raw,
    "fetchAdminQuizzes",
  );
}

export async function createAdminQuiz(
  input: CreateAdminQuizInput,
): Promise<AdminQuiz> {
  const raw = await apiFetch<unknown>(
    `/admin/courses/${encodeURIComponent(input.coursId)}/quizzes`,
    {
      method: "POST",
      body: {
        titre: input.titre,
        questions: input.questions,
        description: input.description,
        dureeMinutes: input.dureeMinutes,
        bareme: input.bareme,
      },
    },
  );
  const parsed = adminQuizResponseSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data.data;
  }
  return {
    id: crypto.randomUUID(),
    titre: input.titre,
    description: input.description ?? null,
    dureeMinutes: input.dureeMinutes ?? null,
    bareme: input.bareme ?? null,
    coursId: input.coursId,
    questionsCount: input.questions.length,
  };
}