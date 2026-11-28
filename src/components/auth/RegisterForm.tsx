"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { CheckCircle2, Loader2, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { register as registerApi } from "@/lib/api/auth";
import {
  fetchClasses,
  fetchYears,
  type AcademicYear,
  type Classe,
} from "@/lib/api/public";
import { ApiError, ConflictError } from "@/lib/api/client";
import { registerSchema, type RegisterInput } from "@/lib/schemas/auth.schema";
import { ROUTES } from "@/lib/constants";

export function RegisterForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [classes, setClasses] = useState<Classe[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      nom: "",
      postNom: "",
      prenom: "",
      email: "",
      telephone: "",
      matricule: "",
      classeId: "",
      anneeAcademiqueId: "",
      rgpdConsent: false,
    },
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoadingOptions(true);
      try {
        const [classesResult, yearsResult] = await Promise.allSettled([
          fetchClasses(),
          fetchYears(),
        ]);

        if (cancelled) return;

        const loadedClasses =
          classesResult.status === "fulfilled" ? classesResult.value : [];
        const loadedYears =
          yearsResult.status === "fulfilled" ? yearsResult.value : [];

        setClasses(loadedClasses);
        setYears(loadedYears);

        if (
          classesResult.status === "rejected" ||
          yearsResult.status === "rejected"
        ) {
          setServerError(
            "Certaines classes ou annees n'ont pas pu etre chargees. Reessayez ou contactez l'administration.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOptions(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = async (data: RegisterInput) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await registerApi(data);
      setSuccess(true);
      reset();
    } catch (err) {
      if (err instanceof ConflictError) {
        setServerError(
          "Un compte avec cet email ou ce matricule existe deja pour cette annee.",
        );
      } else if (err instanceof ApiError) {
        setServerError(
          `Erreur (${err.status}). Verifiez vos informations et reessayez.`,
        );
      } else {
        setServerError("Une erreur est survenue. Reessayez plus tard.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-md border border-success/30 bg-success/5 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Inscription envoyee
        </h2>
        <p className="mt-2 text-sm text-muted">
          Votre demande est en attente de validation par le professeur ou le
          staff. Vous recevrez un email avec vos identifiants apres approbation.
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="nom">Nom</Label>
          <Input
            id="nom"
            type="text"
            autoComplete="family-name"
            error={!!errors.nom}
            {...register("nom")}
          />
          {errors.nom && (
            <p className="text-xs text-danger">{errors.nom.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="postNom">Post-nom</Label>
          <Input
            id="postNom"
            type="text"
            error={!!errors.postNom}
            {...register("postNom")}
          />
          {errors.postNom && (
            <p className="text-xs text-danger">{errors.postNom.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prenom">Prenom</Label>
        <Input
          id="prenom"
          type="text"
          autoComplete="given-name"
          error={!!errors.prenom}
          {...register("prenom")}
        />
        {errors.prenom && (
          <p className="text-xs text-danger">{errors.prenom.message}</p>
        )}
      </div>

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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="telephone">Telephone</Label>
          <Input
            id="telephone"
            type="tel"
            autoComplete="tel"
            error={!!errors.telephone}
            {...register("telephone")}
          />
          {errors.telephone && (
            <p className="text-xs text-danger">{errors.telephone.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="matricule">Matricule</Label>
          <Input
            id="matricule"
            type="text"
            placeholder="00/00000000"
            className="font-mono"
            error={!!errors.matricule}
            {...register("matricule")}
          />
          {errors.matricule && (
            <p className="text-xs text-danger">{errors.matricule.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="anneeAcademiqueId">Annee academique</Label>
          <select
            id="anneeAcademiqueId"
            className="flex h-10 w-full rounded-md border border-border bg-surface px-3 pr-8 py-2 text-sm text-foreground transition-colors duration-fast ease-out focus-visible:outline-none focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            disabled={loadingOptions}
            {...register("anneeAcademiqueId")}
          >
            <option value="">
              {loadingOptions ? "Chargement..." : "Choisir une annee"}
            </option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.libelle}
              </option>
            ))}
          </select>
          {errors.anneeAcademiqueId && (
            <p className="text-xs text-danger">
              {errors.anneeAcademiqueId.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="classeId">Classe</Label>
          <select
            id="classeId"
            className="flex h-10 w-full rounded-md border border-border bg-surface px-3 pr-8 py-2 text-sm text-foreground transition-colors duration-fast ease-out focus-visible:outline-none focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            disabled={loadingOptions}
            {...register("classeId")}
          >
            <option value="">
              {loadingOptions ? "Chargement..." : "Choisir une classe"}
            </option>
            {classes.map((classe) => (
              <option key={classe.id} value={classe.id}>
                {classe.nom} ({classe.code})
              </option>
            ))}
          </select>
          {errors.classeId && (
            <p className="text-xs text-danger">{errors.classeId.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2">
        <input
          id="rgpdConsent"
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          {...register("rgpdConsent")}
        />
        <label htmlFor="rgpdConsent" className="text-sm text-muted">
          J&apos;accepte la politique de confidentialite et le traitement de mes
          donnees personnelles.
        </label>
      </div>
      {errors.rgpdConsent && (
        <p className="text-xs text-danger">{errors.rgpdConsent.message}</p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="w-full"
        disabled={isSubmitting || loadingOptions}
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <UserPlus className="h-4 w-4" />
        )}
        {isSubmitting ? "Envoi..." : "S'inscrire"}
      </Button>

      <p className="text-center text-sm text-muted">
        Deja un compte ?{" "}
        <Link
          href={ROUTES.LOGIN}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </form>
  );
}