import { z } from "zod";

import { apiFetch } from "@/lib/api/client";

// ---------- Dashboard ----------

const dashboardResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .object({
      etudiant: z
        .object({
          nom: z.string(),
          prenom: z.string(),
          matricule: z.string(),
          classe: z.string().optional(),
        })
        .optional(),
      stats: z
        .object({
          tauxPresence: z.number().optional(),
          coursActifs: z.number().optional(),
          tpsEnCours: z.number().optional(),
          quizDisponibles: z.number().optional(),
        })
        .optional(),
      notifications: z.array(z.unknown()).optional(),
    })
    .passthrough()
    .optional(),
});

export type StudentDashboard = z.infer<typeof dashboardResponseSchema>["data"];

export async function fetchStudentDashboard(): Promise<StudentDashboard> {
  const raw = await apiFetch<unknown>("/student/dashboard");
  const parsed = dashboardResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Cours & Détail (TP PDF + Quiz) ----------

const courseSchema = z.object({
  id: z.string(),
  titre: z.string(),
  code: z.string(),
  description: z.string().nullable().optional(),
  volumeHoraire: z.number().optional(),
  isActive: z.boolean().optional(),
  classeId: z.string().optional(),
});

const coursesResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(courseSchema),
});

const studentTpSchema = z.object({
  id: z.string(),
  titre: z.string(),
  description: z.string().nullable().optional(),
  dateLimite: z.string().nullable().optional(),
  ressourceUrl: z.string().nullable().optional(),
  ressourceNomFichier: z.string().nullable().optional(),
  ressourcePdfBase64: z.string().nullable().optional(),
  soumis: z.boolean().optional(),
});

const studentQuizQuestionSchema = z.object({
  id: z.string().optional(),
  question: z.string(),
  options: z.array(z.string()),
});

const studentQuizSchema = z.object({
  id: z.string(),
  titre: z.string(),
  description: z.string().nullable().optional(),
  dureeMinutes: z.number().nullable().optional(),
  bareme: z.number().nullable().optional(),
  questions: z.array(studentQuizQuestionSchema).optional(),
  soumis: z.boolean().optional(),
  noteObtenue: z.number().nullable().optional(),
});

const courseDetailSchema = courseSchema.extend({
  tps: z.array(studentTpSchema).optional(),
  quizzes: z.array(studentQuizSchema).optional(),
});

const courseDetailResponseSchema = z.object({
  success: z.boolean().optional(),
  data: courseDetailSchema,
});

export type StudentCourse = z.infer<typeof courseSchema>;
export type StudentTp = z.infer<typeof studentTpSchema>;
export type StudentQuiz = z.infer<typeof studentQuizSchema>;
export type StudentCourseDetail = z.infer<typeof courseDetailSchema>;

export async function fetchStudentCourses(): Promise<StudentCourse[]> {
  const raw = await apiFetch<unknown>("/student/courses");
  const parsed = coursesResponseSchema.parse(raw);
  return parsed.data;
}

export async function fetchStudentCourseDetail(
  courseId: string,
): Promise<StudentCourseDetail | null> {
  const raw = await apiFetch<unknown>(`/student/courses/${courseId}`).catch(
    () => null,
  );
  if (!raw) return null;
  const parsed = courseDetailResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : null;
}

export interface SubmitTpInput {
  tpId: string;
  commentaire?: string;
  fichierNom?: string;
  fichierPdfBase64?: string;
}

export async function submitStudentTp(input: SubmitTpInput): Promise<void> {
  await apiFetch<unknown>(`/student/tps/${input.tpId}/submit`, {
    method: "POST",
    body: {
      commentaire: input.commentaire,
      contenu: input.commentaire,
      fichierNom: input.fichierNom,
      fichierPdfBase64: input.fichierPdfBase64,
      fichierUrl: input.fichierPdfBase64,
    },
  });
}

export interface SubmitQuizInput {
  quizId: string;
  reponses: Record<number, number>;
}

export async function submitStudentQuiz(
  input: SubmitQuizInput,
): Promise<void> {
  await apiFetch<unknown>(`/student/quizzes/${input.quizId}/submit`, {
    method: "POST",
    body: {
      reponses: input.reponses,
    },
  });
}

// ---------- Cotes ----------

const gradeSchema = z.object({
  id: z.string(),
  titre: z.string().optional(),
  valeur: z.number().optional(),
  maxPoints: z.number().optional(),
  commentaire: z.string().nullable().optional(),
  cours: z
    .object({
      id: z.string(),
      titre: z.string(),
    })
    .optional(),
});

const gradesResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(gradeSchema),
});

export type StudentGrade = z.infer<typeof gradeSchema>;

export async function fetchStudentGrades(): Promise<StudentGrade[]> {
  const raw = await apiFetch<unknown>("/student/grades");
  const parsed = gradesResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Presences ----------

const attendanceStatSchema = z.object({
  total: z.number().optional(),
  present: z.number().optional(),
  absent: z.number().optional(),
  late: z.number().optional(),
  justified: z.number().optional(),
  tauxPresence: z.number().optional(),
});

const attendanceResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z
    .object({
      stats: attendanceStatSchema.optional(),
      historique: z.array(z.unknown()).optional(),
    })
    .optional(),
});

export type StudentAttendance = z.infer<typeof attendanceResponseSchema>["data"];

export async function fetchStudentAttendances(): Promise<StudentAttendance> {
  const raw = await apiFetch<unknown>("/student/attendances");
  const parsed = attendanceResponseSchema.parse(raw);
  return parsed.data;
}

// ---------- Emploi du temps & Paramètres ----------

const studentScheduleSchema = z.object({
  id: z.string(),
  jourSemaine: z.number(),
  heureDebut: z.string(),
  heureFin: z.string(),
  cours: z
    .object({
      id: z.string().optional(),
      titre: z.string(),
      code: z.string(),
    })
    .optional(),
  salle: z
    .object({
      id: z.string().optional(),
      nom: z.string(),
    })
    .optional(),
});

const studentSchedulesResponseSchema = z.object({
  success: z.boolean().optional(),
  data: z.array(studentScheduleSchema),
});

export type StudentSchedule = z.infer<typeof studentScheduleSchema>;

export async function fetchStudentSchedules(): Promise<StudentSchedule[]> {
  const raw = await apiFetch<unknown>("/student/schedules").catch(() => ({
    data: [],
  }));
  const parsed = studentSchedulesResponseSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : [];
}

export interface StudentProfileSettings {
  telephone?: string;
  email?: string;
}

export async function updateStudentSettings(
  input: StudentProfileSettings,
): Promise<void> {
  await apiFetch<unknown>("/student/settings", {
    method: "PATCH",
    body: input,
  });
}