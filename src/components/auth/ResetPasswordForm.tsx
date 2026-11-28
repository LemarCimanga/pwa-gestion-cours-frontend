"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/schemas/auth.schema";
import { ROUTES } from "@/lib/constants";

interface ResetPasswordFormProps {
  studentOnly?: boolean;
}

export function ResetPasswordForm({ studentOnly = false }: ResetPasswordFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token,
      newPassword: "",
      confirmPassword: "",
      isStudent: studentOnly,
    },
  });

  const onSubmit = async (data: ResetPasswordInput) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await resetPassword({
        token: data.token,
        newPassword: data.newPassword,
        isStudent: studentOnly,
      });
      router.push(ROUTES.LOGIN);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setServerError(
          "Lien invalide ou expire. Veuillez refaire une demande de reinitialisation.",
        );
      } else {
        setServerError("Une erreur est survenue. Reessayez plus tard.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded-md border border-warning/30 bg-warning/5 p-6 text-center">
        <p className="text-sm text-warning">
          Lien invalide : le token de reinitialisation est manquant.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {serverError && (
        <div
          role="alert"
          className="rounded-md border-l-2 border-danger bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {serverError}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="newPassword">Nouveau mot de passe</Label>
        <div className="relative">
          <Input
            id="newPassword"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            error={!!errors.newPassword}
            className="pr-10"
            {...register("newPassword")}
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label={showNew ? "Masquer" : "Afficher"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted hover:text-foreground"
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.newPassword && (
          <p className="text-xs text-danger">{errors.newPassword.message}</p>
        )}
        <p className="text-xs text-subtle">Minimum 8 caracteres.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={!!errors.confirmPassword}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p className="text-xs text-danger">{errors.confirmPassword.message}</p>
        )}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <KeyRound className="h-4 w-4" />
        )}
        {isSubmitting ? "Enregistrement..." : "Reinitialiser le mot de passe"}
      </Button>
    </form>
  );
}