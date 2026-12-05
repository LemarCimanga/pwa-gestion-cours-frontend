"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableEmpty,
} from "@/components/ui/table";
import {
  fetchAdminGradeDetail,
  publishGrade,
  type AdminGradeEvaluation,
} from "@/lib/api/admin";

interface GradeDetailPageProps {
  params: Promise<{ id: string }>;
}

interface DraftNote {
  valeur: string;
  commentaire: string;
}

export default function AdminGradeDetailPage({ params }: GradeDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();

  const [evaluation, setEvaluation] = useState<AdminGradeEvaluation | null>(null);
  const [loading, setLoading] = useState(true);
  const [visibilityDurationHours, setVisibilityDurationHours] = useState<number>(24);
  const [drafts, setDrafts] = useState<Record<string, DraftNote>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAdminGradeDetail(id)
      .then((data) => {
        if (!active) return;
        setEvaluation(data);
        setVisibilityDurationHours(
          Math.min(24, Math.max(1, data.visibilityDurationHours ?? 24)),
        );
        const initial: Record<string, DraftNote> = {};
        for (const row of data.notes ?? []) {
          initial[row.inscriptionId] = {
            valeur:
              row.valeur !== null && row.valeur !== undefined
                ? String(row.valeur)
                : "",
            commentaire: row.commentaire ?? "",
          };
        }
        setDrafts(initial);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Impossible de charger les cotes de cette évaluation.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const updateNote = (
    inscriptionId: string,
    field: keyof DraftNote,
    value: string,
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [inscriptionId]: {
        valeur: prev[inscriptionId]?.valeur ?? "",
        commentaire: prev[inscriptionId]?.commentaire ?? "",
        [field]: value,
      },
    }));
  };

  const handlePublishAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluation) return;

    const bareme = evaluation.bareme ?? evaluation.maxPoints ?? 20;
    const cotesPayload: Array<{
      inscriptionId: string;
      valeur: number;
      commentaire?: string;
    }> = [];

    for (const [inscriptionId, draft] of Object.entries(drafts)) {
      if (draft.valeur.trim() === "") continue;
      const num = Number(draft.valeur);
      if (Number.isNaN(num) || num < 0 || num > bareme) {
        toast.error(`Cote invalide (doit être comprise entre 0 et ${bareme}).`);
        return;
      }
      cotesPayload.push({
        inscriptionId,
        valeur: num,
        commentaire: draft.commentaire.trim() || undefined,
      });
    }

    const clampedHours = Math.min(24, Math.max(1, visibilityDurationHours));

    setSubmitting(true);
    try {
      await publishGrade(id, {
        visibilityDurationHours: clampedHours,
        cotes: cotesPayload,
      });
      toast.success(
        `Cotes enregistrées et publiées (${clampedHours}h côté étudiant, conservées côté Prof/Staff).`,
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors de l'enregistrement.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement de la feuille de cotes...
      </div>
    );
  }

  const rows = evaluation?.notes ?? [];
  const bareme = evaluation?.bareme ?? evaluation?.maxPoints ?? 20;

  return (
    <div className="space-y-6">
      <PageHeader
        title={evaluation?.titre ?? "Feuille de cotes"}
        description={
          evaluation?.cours
            ? `${evaluation.cours.code} — ${evaluation.cours.titre} (Barème /${bareme})`
            : `Évaluation #${id}`
        }
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/grades")}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Retour aux évaluations
          </Button>
        }
      />

      <form onSubmit={handlePublishAll} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-primary" />
              Fenêtre de visibilité étudiant & Conservation Prof/Staff
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="visibility-slider">
                Durée d&apos;affichage pour les étudiants (1h – 24h)
              </Label>
              <span className="font-mono text-sm font-semibold text-primary">
                {visibilityDurationHours} h
              </span>
            </div>
            <input
              id="visibility-slider"
              type="range"
              min={1}
              max={24}
              step={1}
              value={visibilityDurationHours}
              onChange={(e) => setVisibilityDurationHours(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex items-center gap-2 rounded-md bg-muted/40 px-3 py-2 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Les cotes saisies restent <strong>toujours visibles et archivées</strong> dans votre espace Prof/Staff, même après expiration des {visibilityDurationHours}h côté étudiant.
              </span>
            </div>
          </CardContent>
        </Card>

        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Étudiant</TableHead>
              <TableHead className="w-36">Cote (/{bareme})</TableHead>
              <TableHead>Observation</TableHead>
              <TableHead>État étudiant</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableEmpty colSpan={4}>
                Aucun étudiant approuvé dans cette classe pour le moment.
              </TableEmpty>
            ) : (
              rows.map((row) => {
                const draft = drafts[row.inscriptionId] ?? {
                  valeur: "",
                  commentaire: "",
                };
                return (
                  <TableRow key={row.inscriptionId}>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {row.nom} {row.prenom ?? ""}
                      </p>
                      {row.matricule && (
                        <p className="font-mono text-xs text-muted">
                          {row.matricule}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.25"
                        min={0}
                        max={bareme}
                        placeholder="—"
                        value={draft.valeur}
                        onChange={(e) =>
                          updateNote(row.inscriptionId, "valeur", e.target.value)
                        }
                        aria-label={`Cote de ${row.nom}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        placeholder="Remarque optionnelle..."
                        value={draft.commentaire}
                        onChange={(e) =>
                          updateNote(
                            row.inscriptionId,
                            "commentaire",
                            e.target.value,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {row.valeur === null || row.valeur === undefined ? (
                        <Badge variant="outline">Non publiée</Badge>
                      ) : row.isVisibleToStudent === false ? (
                        <Badge variant="warning">
                          Expirée étudiant (Archivée ici)
                        </Badge>
                      ) : (
                        <Badge variant="success">Visible étudiant</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting && (
              <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
            )}
            <Save className="mr-2 h-4 w-4" />
            Enregistrer et publier les cotes
          </Button>
        </div>
      </form>
    </div>
  );
}