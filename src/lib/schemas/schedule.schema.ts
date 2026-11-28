import { z } from "zod";

export const createScheduleSchema = z
  .object({
    coursId: z.string().min(1, "Le cours est requis"),
    salleId: z.string().min(1, "La salle est requise"),
    jourSemaine: z.coerce
      .number()
      .int()
      .min(0, "Jour invalide")
      .max(6, "Jour invalide"),
    heureDebut: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format HH:MM attendu"),
    heureFin: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format HH:MM attendu"),
  })
  .refine((data) => data.heureFin > data.heureDebut, {
    message: "L'heure de fin doit etre apres l'heure de debut",
    path: ["heureFin"],
  });

export type CreateScheduleFormInput = z.infer<typeof createScheduleSchema>;