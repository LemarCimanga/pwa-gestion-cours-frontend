"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Megaphone, Send } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  sendGlobalCommunication,
  type AdminClasse,
} from "@/lib/api/admin";

const globalCommSchema = z.object({
  classeId: z.string().min(1, "Veuillez sélectionner une classe cible"),
  titre: z.string().trim().min(2, "Le titre est requis").max(150),
  contenu: z.string().trim().min(5, "Le contenu est requis").max(4000),
});

type GlobalCommForm = z.infer<typeof globalCommSchema>;

interface GlobalCommunicationFormProps {
  classes: AdminClasse[];
}

export function GlobalCommunicationForm({
  classes,
}: GlobalCommunicationFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GlobalCommForm>({
    resolver: zodResolver(globalCommSchema),
    defaultValues: {
      classeId: "",
      titre: "",
      contenu: "",
    },
  });

  const onSubmit = async (values: GlobalCommForm) => {
    setSubmitting(true);
    try {
      await sendGlobalCommunication({
        classeId: values.classeId,
        titre: values.titre.trim(),
        contenu: values.contenu.trim(),
      });
      toast.success("Communiqué envoyé à la classe sélectionnée.");
      reset();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de l'envoi.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Megaphone className="h-4 w-4 text-primary" />
          Nouveau communiqué ciblé par classe
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="comm-classe">Classe concernée</Label>
              <Select
                id="comm-classe"
                error={!!errors.classeId}
                {...register("classeId")}
              >
                <option value="" disabled>
                  Sélectionnez une classe
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.nom}
                    {c.anneeAcademique?.libelle
                      ? ` (${c.anneeAcademique.libelle})`
                      : ""}
                  </option>
                ))}
              </Select>
              {errors.classeId && (
                <p className="text-xs text-danger">{errors.classeId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="comm-titre">Titre du communiqué</Label>
              <Input
                id="comm-titre"
                placeholder="Ex. Report de séance d'algorithmique"
                error={!!errors.titre}
                {...register("titre")}
              />
              {errors.titre && (
                <p className="text-xs text-danger">{errors.titre.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comm-contenu">Contenu du communiqué</Label>
            <textarea
              id="comm-contenu"
              rows={5}
              placeholder="Rédigez votre annonce pour les étudiants de cette classe..."
              className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              {...register("contenu")}
            />
            {errors.contenu && (
              <p className="text-xs text-danger">{errors.contenu.message}</p>
            )}
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || classes.length === 0}
            >
              {submitting && (
                <Loader2
                  aria-hidden="true"
                  className="mr-2 h-4 w-4 animate-spin"
                />
              )}
              <Send className="mr-2 h-4 w-4" />
              Envoyer à la classe
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}