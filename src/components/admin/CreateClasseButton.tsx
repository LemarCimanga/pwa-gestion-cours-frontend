"use client";

import { useEffect, useState } from "react";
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
import { createAdminClasse } from "@/lib/api/admin";
import type { AcademicYear } from "@/lib/api/public";

const schema = z.object({
  nom: z.string().min(2, "Le nom est requis").max(80),
  code: z.string().min(2, "Le code est requis").max(20),
  anneeAcademiqueId: z.string().min(1, "L'annee academique est requise"),
});

type FormInput = z.infer<typeof schema>;

interface CreateClasseButtonProps {
  years: AcademicYear[];
}

export function CreateClasseButton({ years }: CreateClasseButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      nom: "",
      code: "",
      anneeAcademiqueId: years[0]?.id ?? "",
    },
  });

  useEffect(() => {
    if (years[0]?.id) {
      setValue("anneeAcademiqueId", years[0].id);
    }
  }, [years, setValue]);

  const onSubmit = async (data: FormInput) => {
    setSubmitting(true);
    try {
      await createAdminClasse({
        nom: data.nom.trim(),
        code: data.code.trim().toUpperCase(),
        anneeAcademiqueId: data.anneeAcademiqueId,
      });
      toast.success("Classe creee avec succes.");
      reset({
        nom: "",
        code: "",
        anneeAcademiqueId: years[0]?.id ?? "",
      });
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la creation de la classe.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nouvelle classe
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-classe-title"
        describedBy="create-classe-desc"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-classe-title">Nouvelle classe</DialogTitle>
          <DialogDescription id="create-classe-desc">
            Creez une nouvelle promotion ou classe rattachee a une annee academique.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nom">Nom de la classe</Label>
              <Input
                id="nom"
                placeholder="L3 Informatique Appliquee"
                error={!!errors.nom}
                autoFocus
                {...register("nom")}
              />
              {errors.nom && (
                <p className="text-xs text-danger">{errors.nom.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                placeholder="L3-INFO-APP"
                className="font-mono uppercase"
                error={!!errors.code}
                {...register("code")}
              />
              {errors.code && (
                <p className="text-xs text-danger">{errors.code.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="anneeAcademiqueId">Annee academique</Label>
              <Select
                id="anneeAcademiqueId"
                error={!!errors.anneeAcademiqueId}
                {...register("anneeAcademiqueId")}
              >
                <option value="" disabled>
                  Selectionnez une annee
                </option>
                {years.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.libelle}
                  </option>
                ))}
              </Select>
              {errors.anneeAcademiqueId && (
                <p className="text-xs text-danger">
                  {errors.anneeAcademiqueId.message}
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
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || years.length === 0}
              aria-busy={submitting}
            >
              {submitting && (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              )}
              Creer la classe
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}