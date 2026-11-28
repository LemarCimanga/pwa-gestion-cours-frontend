"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import {
  createAdminGrade,
  fetchAdminCourses,
  fetchAdminGrades,
  fetchAdminStudents,
  publishGrade,
  type AdminCourse,
  type AdminGradeEvaluation,
  type Inscription,
} from "@/lib/api/admin";

interface GradeDraftRow {
  inscriptionId: string;
  studentLabel: string;
  matricule: string;
  valeur: string;
  commentaire: string;
}

function formatStudentLabel(s: Inscription): string {
  const e = s.etudiant;
  if (!e) return s.id;
  return (
    [e.nom, e.postNom, e.prenom].filter(Boolean).join(" ").trim() || s.id
  );
}

export default function AdminGradesPage() {
  const [grades, setGrades] = useState<AdminGradeEvaluation[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [students, setStudents] = useState<Inscription[]>([]);

  const [loading, setLoading] = useState(true);

  // Création d'évaluation (POST /api/admin/grades)
  const [titre, setTitre] = useState("");
  const [typeEval, setTypeEval] = useState("");
  const [bareme, setBareme] = useState("20");
  const [coursId, setCoursId] = useState("");
  const [createDurationHours, setCreateDurationHours] = useState("24");
  const [creating, setCreating] = useState(false);

  // Publication des cotes (POST /api/admin/grades/[id]/publish)
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [publishDurationHours, setPublishDurationHours] = useState("24");
  const [draftRows, setDraftRows] = useState<GradeDraftRow[]>([]);
  const [publishing, setPublishing] = useState(false);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedGrades, loadedCourses, loadedStudents] = await Promise.all([
        fetchAdminGrades().catch(() => []),
        fetchAdminCourses().catch(() => []),
        fetchAdminStudents().catch(() => []),
      ]);

      setGrades(loadedGrades);
      setCourses(loadedCourses);
      setStudents(loadedStudents);

      const firstCourse = loadedCourses[0];
      if (firstCourse) {
        setCoursId((prev) => prev || firstCourse.id);
      }

      const firstGrade = loadedGrades[0];
      if (firstGrade) {
        setSelectedGradeId((prev) => prev || firstGrade.id);
      }

      setDraftRows((prev) => {
        const prevMap = new Map(prev.map((r) => [r.inscriptionId, r]));
        return loadedStudents.map((st) => {
          const existing = prevMap.get(st.id);
          return {
            inscriptionId: st.id,
            studentLabel: formatStudentLabel(st),
            matricule: st.etudiant?.matricule ?? "-",
            valeur: existing?.valeur ?? "",
            commentaire: existing?.commentaire ?? "",
          };
        });
      });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger les evaluations.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const handleCreateGrade = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedBareme = Number(bareme);
    const parsedDuration = Math.min(
      24,
      Math.max(1, Number(createDurationHours) || 24),
    );

    if (
      !titre.trim() ||
      !coursId.trim() ||
      Number.isNaN(parsedBareme) ||
      parsedBareme <= 0
    ) {
      toast.error(
        "Veuillez renseigner un titre, un cours et un bareme valide.",
      );
      return;
    }

    setCreating(true);
    try {
      const created = await createAdminGrade({
        coursId: coursId.trim(),
        titre: titre.trim(),
        ...(typeEval.trim() ? { type: typeEval.trim() } : {}),
        bareme: parsedBareme,
        visibilityDurationHours: parsedDuration,
      });

      setTitre("");
      setTypeEval("");
      toast.success("Evaluation creee avec succes.");
      await loadInitialData();
      if (created?.id) {
        setSelectedGradeId(created.id);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la creation de l'evaluation.",
      );
    } finally {
      setCreating(false);
    }
  };

  const updateDraftRow = (
    index: number,
    field: "inscriptionId" | "valeur" | "commentaire",
    value: string,
  ) => {
    setDraftRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const addManualRow = () => {
    setDraftRows((prev) => [
      ...prev,
      {
        inscriptionId: "",
        studentLabel: `Inscription #${prev.length + 1}`,
        matricule: "-",
        valeur: "",
        commentaire: "",
      },
    ]);
  };

  const handlePublishGrades = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedGradeId) {
      toast.error("Selectionnez une evaluation avant de publier les cotes.");
      return;
    }

    const duration = Math.min(
      24,
      Math.max(1, Number(publishDurationHours) || 24),
    );

    const notesPayload = draftRows
      .filter(
        (row) =>
          row.inscriptionId.trim() !== "" && row.valeur.trim() !== "",
      )
      .map((row) => ({
        inscriptionId: row.inscriptionId.trim(),
        valeur: Number(row.valeur),
        ...(row.commentaire.trim()
          ? { commentaire: row.commentaire.trim() }
          : {}),
      }))
      .filter((item) => !Number.isNaN(item.valeur));

    if (notesPayload.length === 0) {
      toast.error("Saisissez au moins une cote valide pour publier.");
      return;
    }

    setPublishing(true);
    try {
      await publishGrade(selectedGradeId, {
        visibilityDurationHours: duration,
        notes: notesPayload,
      });
      toast.success(
        `${notesPayload.length} cote(s) publiee(s) (visibilite : ${duration}h max).`,
      );
      await loadInitialData();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de la publication des cotes.",
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Evaluations & Cotes"
        description="Creez des evaluations et publiez les cotes (visibilite jusqu'a 24h)."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Creation d'evaluation */}
        <form
          onSubmit={handleCreateGrade}
          className="space-y-4 rounded-md border border-border bg-surface p-5"
        >
          <h2 className="text-base font-semibold text-foreground">
            Nouvelle evaluation
          </h2>

          <div className="space-y-2">
            <Label htmlFor="grade-titre">Titre</Label>
            <Input
              id="grade-titre"
              type="text"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex: Interrogation 1 - Algorithmique"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="grade-cours">Cours</Label>
              {courses.length > 0 ? (
                <Select
                  id="grade-cours"
                  value={coursId}
                  onChange={(e) => setCoursId(e.target.value)}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titre} ({c.code})
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id="grade-cours"
                  type="text"
                  required
                  value={coursId}
                  onChange={(e) => setCoursId(e.target.value)}
                  placeholder="ID du cours"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="grade-type">Type (optionnel)</Label>
              <Input
                id="grade-type"
                type="text"
                value={typeEval}
                onChange={(e) => setTypeEval(e.target.value)}
                placeholder="Ex: Interro, Examen, TP"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="grade-bareme">Bareme</Label>
              <Input
                id="grade-bareme"
                type="number"
                min={1}
                step="any"
                required
                value={bareme}
                onChange={(e) => setBareme(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="grade-duration">Duree visibilite (h, max 24)</Label>
              <Input
                id="grade-duration"
                type="number"
                min={1}
                max={24}
                value={createDurationHours}
                onChange={(e) => setCreateDurationHours(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={creating}>
              {creating && (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              )}
              Creer l&apos;evaluation
            </Button>
          </div>
        </form>

        {/* Liste des evaluations */}
        <div className="space-y-4 rounded-md border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              Evaluations enregistrees
            </h2>
            <Badge variant="primary">{grades.length}</Badge>
          </div>

          {loading ? (
            <p className="text-sm text-muted">Chargement...</p>
          ) : grades.length === 0 ? (
            <EmptyState
              icon={Award}
              title="Aucune evaluation"
              description="Creez une premiere evaluation pour publier des cotes."
            />
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {grades.map((g) => (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedGradeId(g.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedGradeId(g.id);
                    }
                  }}
                  className={`cursor-pointer rounded-md border p-3 text-sm transition-colors duration-fast ${
                    selectedGradeId === g.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-surface-hover"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {g.titre}
                    </span>
                    <Badge variant="default">/{g.bareme}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {g.cours?.titre ?? g.coursId ?? "Cours"} &middot; Visibilite :{" "}
                    {g.visibilityDurationHours}h
                    {g.publishedAt ? " · Publiee" : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Publication des cotes */}
      <form
        onSubmit={handlePublishGrades}
        className="space-y-4 rounded-md border border-border bg-surface p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Publier des cotes
            </h2>
            <p className="text-xs text-muted">
              Saisissez les notes par inscription puis publiez.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="publish-grade-select">Evaluation</Label>
              <Select
                id="publish-grade-select"
                value={selectedGradeId}
                onChange={(e) => setSelectedGradeId(e.target.value)}
                className="w-56"
              >
                <option value="">-- Choisir --</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.titre} (/{g.bareme})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="publish-duration">Duree (h, max 24)</Label>
              <Input
                id="publish-duration"
                type="number"
                min={1}
                max={24}
                value={publishDurationHours}
                onChange={(e) => setPublishDurationHours(e.target.value)}
                className="w-24"
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addManualRow}
            >
              <Plus className="h-4 w-4" />
              Ajouter ligne
            </Button>
          </div>
        </div>

        {draftRows.length === 0 && students.length === 0 ? (
          <p className="text-sm text-muted">
            Aucun etudiant charge automatiquement. Cliquez sur &laquo; Ajouter
            ligne &raquo; pour saisir un identifiant d&apos;inscription.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Etudiant / Inscription ID</TableHead>
                <TableHead>Matricule</TableHead>
                <TableHead>Cote</TableHead>
                <TableHead>Commentaire</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {draftRows.map((row, idx) => (
                <TableRow key={`${row.inscriptionId || "row"}-${idx}`}>
                  <TableCell>
                    <div className="text-xs font-medium text-foreground">
                      {row.studentLabel}
                    </div>
                    <Input
                      type="text"
                      value={row.inscriptionId}
                      onChange={(e) =>
                        updateDraftRow(idx, "inscriptionId", e.target.value)
                      }
                      placeholder="inscriptionId"
                      className="mt-1 h-8 text-xs"
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted">
                    {row.matricule}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="any"
                      min={0}
                      value={row.valeur}
                      onChange={(e) =>
                        updateDraftRow(idx, "valeur", e.target.value)
                      }
                      placeholder="Note"
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="text"
                      value={row.commentaire}
                      onChange={(e) =>
                        updateDraftRow(idx, "commentaire", e.target.value)
                      }
                      placeholder="Observation (optionnel)"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={publishing}>
            {publishing && (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            )}
            Publier les cotes
          </Button>
        </div>
      </form>
    </div>
  );
}