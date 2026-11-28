"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, FileUp, Loader2, Plus } from "lucide-react";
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
import {
  createAdminTp,
  fileToDataUrl,
  type AdminCourse,
} from "@/lib/api/admin";

interface CreateTpButtonProps {
  courses: AdminCourse[];
}

export function CreateTpButton({ courses }: CreateTpButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [coursId, setCoursId] = useState("");
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [dateLimite, setDateLimite] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) {
      setPdfFile(null);
      return;
    }
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error("Veuillez sélectionner un fichier au format PDF.");
      e.target.value = "";
      return;
    }
    setPdfFile(file);
  };

  const handleCreateTp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coursId || !titre.trim()) {
      toast.error("Veuillez sélectionner un cours et saisir le titre du TP.");
      return;
    }

    setSubmitting(true);
    try {
      let ressourcePdfBase64: string | undefined;
      let ressourceNomFichier: string | undefined;

      if (pdfFile) {
        ressourcePdfBase64 = await fileToDataUrl(pdfFile);
        ressourceNomFichier = pdfFile.name;
      }

      await createAdminTp({
        coursId,
        titre: titre.trim(),
        description: description.trim() || undefined,
        dateLimite: dateLimite || undefined,
        ressourceNomFichier,
        ressourcePdfBase64,
        ressourceUrl: ressourcePdfBase64,
      });

      toast.success(
        pdfFile
          ? `TP déposé avec le fichier PDF « ${pdfFile.name} ».`
          : "TP déposé et publié pour les étudiants.",
      );
      setCoursId("");
      setTitre("");
      setDescription("");
      setDateLimite("");
      setPdfFile(null);
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors du dépôt du TP.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Déposer un TP (PDF)
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-tp-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle id="create-tp-title" className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-primary" />
            Déposer un Travail Pratique (Fichier PDF)
          </DialogTitle>
          <DialogDescription>
            Déposez le fichier PDF du TP pour un cours : le système le traite comme document rempli/déposé pour les étudiants.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreateTp}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tp-cours">Cours concerné</Label>
              <Select
                id="tp-cours"
                value={coursId}
                onChange={(e) => setCoursId(e.target.value)}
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="tp-titre">Titre du TP</Label>
              <Input
                id="tp-titre"
                placeholder="Ex. TP 1 — Modélisation relationnelle SQL"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tp-deadline">Date limite de remise</Label>
                <Input
                  id="tp-deadline"
                  type="datetime-local"
                  value={dateLimite}
                  onChange={(e) => setDateLimite(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tp-pdf">Fichier TP (PDF)</Label>
                <Input
                  id="tp-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {pdfFile && (
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate font-medium">{pdfFile.name}</span>
                <span className="font-mono text-muted shrink-0">
                  ({Math.max(1, Math.round(pdfFile.size / 1024))} Ko — PDF prêt)
                </span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="tp-description">Consignes / Remarques</Label>
              <textarea
                id="tp-description"
                rows={4}
                placeholder="Précisez les consignes, critères d'évaluation ou remarques sur le PDF..."
                className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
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
                <Loader2
                  aria-hidden="true"
                  className="mr-2 h-4 w-4 animate-spin"
                />
              )}
              Déposer le TP
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}