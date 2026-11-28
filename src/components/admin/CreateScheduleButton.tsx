"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { ConflictError } from "@/lib/api/client";
import {
  createAdminSchedule,
  type AdminClasse,
  type AdminCourse,
  type AdminRoom,
} from "@/lib/api/admin";
import {
  createScheduleSchema,
  type CreateScheduleFormInput,
} from "@/lib/schemas/schedule.schema";
import { WEEKDAYS } from "@/lib/constants";

interface CreateScheduleButtonProps {
  courses: AdminCourse[];
  rooms: AdminRoom[];
}

export function CreateScheduleButton({
  courses,
  rooms,
}: CreateScheduleButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateScheduleFormInput>({
    resolver: zodResolver(createScheduleSchema),
    defaultValues: {
      coursId: "",
      salleId: "",
      jourSemaine: 1,
      heureDebut: "08:00",
      heureFin: "10:00",
    },
  });

  const onSubmit = async (data: CreateScheduleFormInput) => {
    setSubmitting(true);
    try {
      await createAdminSchedule({
        coursId: data.coursId,
        salleId: data.salleId,
        jourSemaine: data.jourSemaine,
        heureDebut: data.heureDebut,
        heureFin: data.heureFin,
      });
      toast.success("Horaire cree avec succes.");
      reset();
      setOpen(false);
      router.refresh();
    } catch (err) {
      if (err instanceof ConflictError) {
        toast.error(
          "Conflit d'horaire : cette salle est deja occupee sur ce creneau.",
          { duration: 6000 },
        );
      } else {
        toast.error(
          err instanceof Error ? err.message : "Erreur lors de la creation.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Nouvel horaire
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-schedule-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-schedule-title">Nouvel horaire</DialogTitle>
          <DialogDescription>
            Planifiez un cours dans une salle a un creneau donne.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="coursId">Cours</Label>
              <Select
                id="coursId"
                error={!!errors.coursId}
                {...register("coursId")}
              >
                <option value="" disabled>
                  Selectionnez un cours
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre} ({c.code})
                  </option>
                ))}
              </Select>
              {errors.coursId && (
                <p className="text-xs text-danger">{errors.coursId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="salleId">Salle</Label>
              <Select
                id="salleId"
                error={!!errors.salleId}
                {...register("salleId")}
              >
                <option value="" disabled>
                  Selectionnez une salle
                </option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nom}
                    {r.capacite ? ` (${r.capacite} places)` : ""}
                  </option>
                ))}
              </Select>
              {errors.salleId && (
                <p className="text-xs text-danger">{errors.salleId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="jourSemaine">Jour</Label>
              <Select
                id="jourSemaine"
                error={!!errors.jourSemaine}
                {...register("jourSemaine")}
              >
                {WEEKDAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </Select>
              {errors.jourSemaine && (
                <p className="text-xs text-danger">
                  {errors.jourSemaine.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="heureDebut">Heure debut</Label>
                <Input
                  id="heureDebut"
                  type="time"
                  error={!!errors.heureDebut}
                  {...register("heureDebut")}
                />
                {errors.heureDebut && (
                  <p className="text-xs text-danger">
                    {errors.heureDebut.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="heureFin">Heure fin</Label>
                <Input
                  id="heureFin"
                  type="time"
                  error={!!errors.heureFin}
                  {...register("heureFin")}
                />
                {errors.heureFin && (
                  <p className="text-xs text-danger">
                    {errors.heureFin.message}
                  </p>
                )}
              </div>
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
              Creer l&apos;horaire
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}