"use client";

import { useEffect, useState } from "react";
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

  const [coursId, setCoursId] = useState(courses[0]?.id ?? "");
  const [titre, setTitre] = useState("");
  const [consignes, setConsignes] = useState("");
  const [dateLimite, setDateLimite] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  useEffect(() => {
    if (!coursId && courses[0]?.id) {
      setCoursId(courses[0].id);
    }
  }, [coursId, courses]);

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
      toast.error("Veuillez selectionner un fichier au format PDF.");
      e.target.value = "";
      return;
    }
    setPdfFile(file);
  };

  const handleCreateTp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coursId || !titre.trim()) {
      toast.error("Veuillez selectionner un cours et saisir le titre du TP.");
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

      const isoDeadline = dateLimite
        ? new Date(dateLimite).toISOString()
        : undefined;

      await createAdminTp({
        coursId,
        titre: titre.trim(),
        consignes: consignes.trim() || undefined,
        description: consignes.trim() || undefined,
        dateLimite: isoDeadline,
        ressourceNomFichier,
        ressourcePdfBase64,
        ressourceUrl: ressourcePdfBase64,
      });

      toast.success(
        pdfFile
          ? `TP depose avec le fichier PDF « ${pdfFile.name} ».`
          : "TP depose et publie pour le cours.",
      );
      setCoursId(courses[0]?.id ?? "");
      setTitre("");
      setConsignes("");
      setDateLimite("");
      setPdfFile(null);
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors du depot du TP.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Deposer un TP (PDF)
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
            Deposer un Travail Pratique
          </DialogTitle>
          <DialogDescription>
            Rattachez un TP a un cours existant (titre, consignes, date limite et optionnellement un PDF).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreateTp}>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tp-cours">Cours concerne</Label>
              <Select
                id="tp-cours"
                value={coursId}
                onChange={(e) => setCoursId(e.target.value)}
                required
              >
                <option value="" disabled>
                  Selectionnez un cours
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.titre}
                    {c.classe?.nom ? ` (${c.classe.nom})` : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tp-titre">Titre du TP</Label>
              <Input
                id="tp-titre"
                placeholder="Ex. TP 1 — Modelisation relationnelle SQL"
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                required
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
                <Label htmlFor="tp-pdf">Fichier TP (PDF optionnel)</Label>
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
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate font-medium">{pdfFile.name}</span>
                <span className="shrink-0 font-mono text-muted">
                  ({Math.max(1, Math.round(pdfFile.size / 1024))} Ko — PDF pret)
                </span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="tp-consignes">Consignes</Label>
              <textarea
                id="tp-consignes"
                rows={4}
                placeholder="Precisez les consignes et criteres d'evaluation du TP..."
                className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                value={consignes}
                onChange={(e) => setConsignes(e.target.value)}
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
              Deposer le TP
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}