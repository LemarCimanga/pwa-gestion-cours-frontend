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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { createAdminGrade, type AdminCourse } from "@/lib/api/admin";

const schema = z.object({
  coursId: z.string().min(1, "Le cours est requis"),
  titre: z.string().trim().min(2, "Le titre est requis").max(120),
  type: z.enum(["INTERRO", "TP", "EXAMEN", "DEVOIR"]),
  bareme: z.coerce.number().min(1, "Barème min 1").max(100, "Barème max 100"),
  visibilityDurationHours: z.coerce.number().int().min(1).max(24),
});

type FormValues = z.infer<typeof schema>;

interface CreateGradeButtonProps {
  courses: AdminCourse[];
}

export function CreateGradeButton({ courses }: CreateGradeButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      coursId: "",
      titre: "",
      type: "INTERRO",
      bareme: 20,
      visibilityDurationHours: 24,
    },
  });

  const duration = watch("visibilityDurationHours");

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const created = await createAdminGrade(values);
      toast.success("Évaluation créée. Vous pouvez saisir les cotes.");
      reset();
      setOpen(false);
      router.push(`/admin/grades/${created.id}`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la création.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nouvelle évaluation
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-grade-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-grade-title">Nouvelle évaluation</DialogTitle>
          <DialogDescription>
            Définissez la durée d&apos;affichage étudiant (1h–24h). Les cotes restent archivées en permanence pour le Prof et le Staff.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="grade-cours">Cours</Label>
              <Select
                id="grade-cours"
                error={!!errors.coursId}
                {...register("coursId")}
              >
                <option value="" disabled>
                  Sélectionnez un cours
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.titre}
                  </option>
                ))}
              </Select>
              {errors.coursId && (
                <p className="text-xs text-danger">{errors.coursId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="grade-titre">Intitulé de l&apos;évaluation</Label>
              <Input
                id="grade-titre"
                placeholder="Ex. Interrogation 1"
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
                <Label htmlFor="grade-type">Type</Label>
                <Select id="grade-type" {...register("type")}>
                  <option value="INTERRO">Interrogation</option>
                  <option value="TP">Travaux Pratiques (TP)</option>
                  <option value="DEVOIR">Devoir</option>
                  <option value="EXAMEN">Examen</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="grade-bareme">Barème</Label>
                <Input
                  id="grade-bareme"
                  type="number"
                  min={1}
                  max={100}
                  error={!!errors.bareme}
                  {...register("bareme")}
                />
                {errors.bareme && (
                  <p className="text-xs text-danger">{errors.bareme.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="grade-duration">
                  Visibilité étudiant (1h – 24h)
                </Label>
                <span className="font-mono text-sm font-semibold text-primary">
                  {duration} h
                </span>
              </div>
              <input
                id="grade-duration"
                type="range"
                min={1}
                max={24}
                step={1}
                className="w-full accent-primary"
                {...register("visibilityDurationHours")}
              />
              <p className="text-xs text-muted">
                Après {duration}h, la cote disparaît côté étudiant mais reste visible ici pour le Prof et le Staff.
              </p>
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
              Créer et saisir les cotes
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}