import { z } from "zod";

import { apiFetch } from "@/lib/api/client";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  LoginResponse,
  RegisterInput,
  RegisterResponse,
  ResetPasswordInput,
} from "@/lib/schemas/auth.schema";

const loginResponseSchema = z.object({
  success: z.boolean(),
  role: z.enum(["STUDENT", "PROF", "STAFF"]),
  mustChangePassword: z.boolean().optional().default(false),
});

const registerResponseSchema = z.object({
  success: z.boolean(),
  inscriptionId: z.string(),
});

const genericSuccessSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

// ---------- Login ----------

export async function login(input: LoginInput): Promise<LoginResponse> {
  const raw = await apiFetch<unknown>("/auth/login", {
    method: "POST",
    body: {
      email: input.email.trim().toLowerCase(),
      password: input.password.trim(),
      isStudent: input.isStudent,
    },
    skipAuthRefresh: true,
  });
  return loginResponseSchema.parse(raw);
}

// ---------- Logout ----------

export async function logout(): Promise<void> {
  await apiFetch<unknown>("/auth/logout", {
    method: "POST",
    skipAuthRefresh: true,
  });
}

// ---------- Register ----------

export async function register(
  input: RegisterInput,
): Promise<RegisterResponse> {
  const raw = await apiFetch<unknown>("/auth/register", {
    method: "POST",
    body: {
      ...input,
      email: input.email.trim().toLowerCase(),
      nom: input.nom.trim(),
      postNom: input.postNom.trim(),
      prenom: input.prenom.trim(),
      telephone: input.telephone.trim(),
      matricule: input.matricule.trim(),
    },
    skipAuthRefresh: true,
  });
  return registerResponseSchema.parse(raw);
}

// ---------- Change password ----------

export async function changePassword(
  input: Omit<ChangePasswordInput, "confirmPassword">,
): Promise<{ success: boolean; message?: string }> {
  const raw = await apiFetch<unknown>("/auth/change-password", {
    method: "POST",
    body: {
      oldPassword: input.oldPassword.trim(),
      newPassword: input.newPassword.trim(),
    },
  });
  return genericSuccessSchema.parse(raw);
}

// ---------- Forgot password ----------

export async function forgotPassword(
  input: ForgotPasswordInput,
): Promise<{ success: boolean; message?: string }> {
  const raw = await apiFetch<unknown>("/auth/forgot-password", {
    method: "POST",
    body: {
      email: input.email.trim().toLowerCase(),
      isStudent: input.isStudent,
    },
    skipAuthRefresh: true,
  });
  return genericSuccessSchema.parse(raw);
}

// ---------- Reset password ----------

export async function resetPassword(
  input: Omit<ResetPasswordInput, "confirmPassword">,
): Promise<{ success: boolean; message?: string }> {
  const raw = await apiFetch<unknown>("/auth/reset-password", {
    method: "POST",
    body: {
      token: input.token.trim(),
      newPassword: input.newPassword.trim(),
      isStudent: input.isStudent,
    },
    skipAuthRefresh: true,
  });
  return genericSuccessSchema.parse(raw);
}