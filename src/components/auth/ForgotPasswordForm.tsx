"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Mail, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword } from "@/lib/api/auth";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/schemas/auth.schema";
import { ROUTES } from "@/lib/constants";

interface ForgotPasswordFormProps {
  studentOnly?: boolean;
}

export function ForgotPasswordForm({
  studentOnly = false,
}: ForgotPasswordFormProps) {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "", isStudent: studentOnly },
  });

  const onSubmit = async (data: ForgotPasswordInput) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await forgotPassword({ ...data, isStudent: studentOnly });
    } catch {
      // On affiche le meme message que le succes pour ne pas reveler
      // l'existence d'un compte (best practice de securite).
    } finally {
      setIsSubmitting(false);
      setSent(true);
    }
  };

  if (sent) {
    return (
      <div className="rounded-md border border-border bg-surface-elevated p-6 text-center">
        <Mail className="mx-auto h-10 w-10 text-primary" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Demande prise en compte
        </h2>
        <p className="mt-2 text-sm text-muted">
          Si un compte est associe a cette adresse email, un lien de
          reinitialisation vous sera envoye dans quelques instants. Pensez a
          verifier vos courriers indesirables.
        </p>
        <Link
          href={ROUTES.LOGIN}
          className="mt-6 inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
        >
          Retour a la connexion
        </Link>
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
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          error={!!errors.email}
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs text-danger">{errors.email.message}</p>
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
          <Mail className="h-4 w-4" />
        )}
        {isSubmitting ? "Envoi..." : "Envoyer le lien de reinitialisation"}
      </Button>

      <p className="text-center text-sm text-muted">
        <Link
          href={ROUTES.LOGIN}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Retour a la connexion
        </Link>
      </p>
    </form>
  );
}