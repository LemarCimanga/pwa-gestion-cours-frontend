"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DoorOpen, Loader2, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, ConflictError } from "@/lib/api/client";
import {
  createAdminRoom,
  deleteAdminRoom,
  type AdminRoom,
} from "@/lib/api/admin";

const schema = z.object({
  nom: z.string().trim().min(1, "Le nom est requis").max(80),
  capacite: z.coerce
    .number()
    .int("La capacite doit etre un entier")
    .min(1, "La capacite doit etre au moins 1")
    .max(1000, "La capacite ne peut pas depasser 1000"),
});

type FormInput = z.infer<typeof schema>;

interface RoomsTableProps {
  rooms: AdminRoom[];
}

export function RoomsTable({ rooms }: RoomsTableProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingRoom, setDeletingRoom] = useState<AdminRoom | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput>({
    resolver: zodResolver(schema),
    defaultValues: { nom: "", capacite: 50 },
  });

  const onSubmit = async (data: FormInput) => {
    setSubmitting(true);
    try {
      await createAdminRoom({
        nom: data.nom.trim(),
        capacite: data.capacite,
      });
      toast.success("Salle creee avec succes.");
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

  const handleDelete = async () => {
    if (!deletingRoom || loadingDelete) return;
    const targetRoom = deletingRoom;
    setLoadingDelete(true);
    try {
      await deleteAdminRoom(targetRoom.id);
      toast.success("Salle supprimee.");
      setDeletingRoom(null);
      router.refresh();
    } catch (err) {
      if (err instanceof ConflictError) {
        const payload = err.payload as { message?: string } | null;
        toast.error(
          payload?.message ??
            "Impossible de supprimer cette salle car elle est utilisee dans un horaire.",
          { duration: 6000 },
        );
        setDeletingRoom(null);
        return;
      }

      if (err instanceof ApiError && err.status === 404) {
        toast.info("Cette salle n'existe plus ou a deja ete supprimee.");
        setDeletingRoom(null);
        router.refresh();
        return;
      }

      toast.error(
        err instanceof Error ? err.message : "Erreur lors de la suppression.",
      );
    } finally {
      setLoadingDelete(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Nouvelle salle
        </Button>
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="Aucune salle"
          description="Commencez par creer une salle pour planifier vos cours."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Salle</TableHead>
              <TableHead>Capacite</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.map((room) => (
              <TableRow key={room.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <DoorOpen className="h-4 w-4 text-primary" />
                    <span className="font-medium text-foreground">
                      {room.nom}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {room.capacite ?? "-"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={loadingDelete}
                    onClick={() => setDeletingRoom(room)}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                    Supprimer
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-room-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-room-title">Nouvelle salle</DialogTitle>
          <DialogDescription>
            Creez une salle physique ou un auditoire.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nom">Nom de la salle</Label>
              <Input
                id="nom"
                placeholder="Auditoire A"
                error={!!errors.nom}
                autoFocus
                {...register("nom")}
              />
              {errors.nom && (
                <p className="text-xs text-danger">{errors.nom.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="capacite">Capacite</Label>
              <Input
                id="capacite"
                type="number"
                min={1}
                max={1000}
                placeholder="50"
                error={!!errors.capacite}
                {...register("capacite")}
              />
              {errors.capacite && (
                <p className="text-xs text-danger">{errors.capacite.message}</p>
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
              Creer la salle
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deletingRoom}
        onClose={() => {
          if (!loadingDelete) setDeletingRoom(null);
        }}
        onConfirm={handleDelete}
        loading={loadingDelete}
        title="Supprimer cette salle ?"
        description={`La salle "${deletingRoom?.nom}" sera definitivement supprimee.`}
        confirmLabel="Supprimer"
        variant="danger"
      />
    </div>
  );
}