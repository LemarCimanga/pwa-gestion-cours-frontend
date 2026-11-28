"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/api/auth";
import { RateLimitError, UnauthorizedError } from "@/lib/api/client";
import { loginSchema, type LoginInput } from "@/lib/schemas/auth.schema";
import { ROUTES } from "@/lib/constants";

interface LoginFormProps {
  studentOnly?: boolean;
}

export function LoginForm({ studentOnly = false }: LoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      isStudent: studentOnly,
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    setIsSubmitting(true);

    try {
      let result;

      if (studentOnly) {
        // Formulaire dedie etudiant : on tente uniquement en tant qu'etudiant
        result = await login({ ...data, isStudent: true });
      } else {
        // Formulaire generique : on tente etudiant, puis admin si 401
        try {
          result = await login({ ...data, isStudent: true });
        } catch (err) {
          if (err instanceof UnauthorizedError) {
            result = await login({ ...data, isStudent: false });
          } else {
            throw err;
          }
        }
      }

      // Succes
      if (result.mustChangePassword) {
        router.push(ROUTES.CHANGE_PASSWORD);
        return;
      }

      router.push(
        result.role === "STUDENT"
          ? ROUTES.STUDENT.DASHBOARD
          : ROUTES.ADMIN.DASHBOARD,
      );
      router.refresh();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setServerError("Email ou mot de passe incorrect.");
      } else if (err instanceof RateLimitError) {
        const min = err.retryAfterSeconds
          ? Math.ceil(err.retryAfterSeconds / 60)
          : 15;
        setServerError(
          `Trop de tentatives. Reessayez dans ${min} minute${min > 1 ? "s" : ""}.`,
        );
      } else {
        setServerError(
          "Une erreur est survenue. Veuillez reessayer plus tard.",
        );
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

      <div className="space-y-2">
        <Label htmlFor="password">Mot de passe</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Votre mot de passe"
            error={!!errors.password}
            className="pr-10"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Masquer" : "Afficher"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted hover:text-foreground focus-visible:outline-none"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-danger">{errors.password.message}</p>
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
          <LogIn className="h-4 w-4" />
        )}
        {isSubmitting ? "Connexion..." : "Se connecter"}
      </Button>
    </form>
  );
}