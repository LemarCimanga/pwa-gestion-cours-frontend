"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePassword } from "@/lib/api/auth";
import { ApiError, UnauthorizedError } from "@/lib/api/client";
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from "@/lib/schemas/auth.schema";
import { ROUTES } from "@/lib/constants";

export function ChangePasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ChangePasswordInput) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await changePassword({
        oldPassword: data.oldPassword,
        newPassword: data.newPassword,
      });
      router.push(ROUTES.LOGIN);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setServerError("Session expiree. Veuillez vous reconnecter.");
        setTimeout(() => router.push(ROUTES.LOGIN), 1500);
      } else if (err instanceof ApiError && err.status === 400) {
        setServerError(
          "Mot de passe actuel incorrect, ou nouveau mot de passe invalide.",
        );
      } else {
        setServerError("Une erreur est survenue. Reessayez plus tard.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <Label htmlFor="oldPassword">Mot de passe actuel</Label>
        <div className="relative">
          <Input
            id="oldPassword"
            type={showOld ? "text" : "password"}
            autoComplete="current-password"
            error={!!errors.oldPassword}
            className="pr-10"
            {...register("oldPassword")}
          />
          <button
            type="button"
            onClick={() => setShowOld((v) => !v)}
            aria-label={showOld ? "Masquer" : "Afficher"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted hover:text-foreground"
          >
            {showOld ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.oldPassword && (
          <p className="text-xs text-danger">{errors.oldPassword.message}</p>
        )}
      </div>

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
        <p className="text-xs text-subtle">
          Minimum 8 caracteres. Apres cette etape, vous ne pourrez plus modifier
          votre mot de passe vous-meme.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmer le nouveau mot de passe</Label>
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
        {isSubmitting ? "Enregistrement..." : "Changer le mot de passe"}
      </Button>
    </form>
  );
}