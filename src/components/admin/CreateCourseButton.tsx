"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { createAdminCourse, type AdminClasse } from "@/lib/api/admin";

const schema = z.object({
  titre: z.string().trim().min(1, "Le titre est requis").max(120),
  code: z.string().trim().min(1, "Le code est requis").max(20),
  description: z.string().trim().max(500).optional(),
  volumeHoraire: z.coerce
    .number()
    .int("Le volume doit etre un entier")
    .min(1, "Au moins 1 heure")
    .max(500, "Maximum 500 heures"),
  classeId: z.string().min(1, "La classe est requise"),
});

type FormInput = z.infer<typeof schema>;

interface CreateCourseButtonProps {
  classes: AdminClasse[];
}

export function CreateCourseButton({ classes }: CreateCourseButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      titre: "",
      code: "",
      description: "",
      volumeHoraire: 30,
      classeId: "",
    },
  });

  const onSubmit = async (data: FormInput) => {
    setSubmitting(true);
    try {
      await createAdminCourse({
        titre: data.titre.trim(),
        code: data.code.trim().toUpperCase(),
        description: data.description?.trim() || undefined,
        volumeHoraire: data.volumeHoraire,
        classeId: data.classeId,
      });
      toast.success("Cours cree avec succes.");
      reset();
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la creation.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nouveau cours
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-course-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-course-title">Nouveau cours</DialogTitle>
          <DialogDescription>
            Creez un cours pour une classe et une annee donnee.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="titre">Titre du cours</Label>
              <Input
                id="titre"
                placeholder="Algorithmique et Programmation"
                error={!!errors.titre}
                autoFocus
                {...register("titre")}
              />
              {errors.titre && (
                <p className="text-xs text-danger">{errors.titre.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input
                  id="code"
                  placeholder="ALGO-101"
                  className="font-mono uppercase"
                  error={!!errors.code}
                  {...register("code")}
                />
                {errors.code && (
                  <p className="text-xs text-danger">{errors.code.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="volumeHoraire">Volume horaire (h)</Label>
                <Input
                  id="volumeHoraire"
                  type="number"
                  min={1}
                  max={500}
                  error={!!errors.volumeHoraire}
                  {...register("volumeHoraire")}
                />
                {errors.volumeHoraire && (
                  <p className="text-xs text-danger">
                    {errors.volumeHoraire.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="classeId">Classe</Label>
              <Select
                id="classeId"
                error={!!errors.classeId}
                {...register("classeId")}
              >
                <option value="" disabled>
                  Selectionnez une classe
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} ({c.code})
                  </option>
                ))}
              </Select>
              {errors.classeId && (
                <p className="text-xs text-danger">{errors.classeId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optionnelle)</Label>
              <textarea
                id="description"
                rows={3}
                placeholder="Breve description du cours..."
                className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-danger">
                  {errors.description.message}
                </p>
              )}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Annuler
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting && (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              )}
              Creer le cours
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}