import { z } from "zod";

// ---------- Constantes de validation ----------

const MATRICULE_REGEX = /^\d{2}\/\d{8}$/;
const PASSWORD_MIN = 8;

// ---------- Login ----------

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "L'email est requis")
    .email("Format d'email invalide"),
  password: z
    .string()
    .min(1, "Le mot de passe est requis"),
  isStudent: z.boolean().default(false),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const loginResponseSchema = z.object({
  success: z.boolean(),
  role: z.enum(["STUDENT", "PROF", "STAFF"]),
  mustChangePassword: z.boolean().optional().default(false),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

// ---------- Register ----------

export const registerSchema = z.object({
  nom: z.string().min(1, "Le nom est requis").max(80),
  postNom: z.string().min(1, "Le post-nom est requis").max(80),
  prenom: z.string().min(1, "Le prenom est requis").max(80),
  email: z
    .string()
    .min(1, "L'email est requis")
    .email("Format d'email invalide"),
  telephone: z
    .string()
    .min(8, "Le telephone doit contenir au moins 8 chiffres")
    .max(20),
  matricule: z
    .string()
    .regex(MATRICULE_REGEX, "Format attendu : 00/00000000"),
  classeId: z.string().min(1, "La classe est requise"),
  anneeAcademiqueId: z.string().min(1, "L'annee academique est requise"),
  rgpdConsent: z
    .boolean()
    .refine((v) => v === true, "Vous devez accepter la politique de confidentialite"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const registerResponseSchema = z.object({
  success: z.boolean(),
  inscriptionId: z.string(),
});

export type RegisterResponse = z.infer<typeof registerResponseSchema>;

// ---------- Change password ----------

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "L'ancien mot de passe est requis"),
    newPassword: z
      .string()
      .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caracteres`),
    confirmPassword: z.string().min(1, "La confirmation est requise"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// ---------- Forgot password ----------

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "L'email est requis")
    .email("Format d'email invalide"),
  isStudent: z.boolean().default(false),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// ---------- Reset password ----------

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Le token est requis"),
    newPassword: z
      .string()
      .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caracteres`),
    confirmPassword: z.string().min(1, "La confirmation est requise"),
    isStudent: z.boolean().default(false),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les deux mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ---------- Reponses generiques ----------

export const genericSuccessSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

export type GenericSuccess = z.infer<typeof genericSuccessSchema>;