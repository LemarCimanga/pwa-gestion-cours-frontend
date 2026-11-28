"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, Loader2, Plus } from "lucide-react";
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
import { createAdminQuiz, type AdminCourse } from "@/lib/api/admin";

interface CreateQuizButtonProps {
  courses: AdminCourse[];
}

export function CreateQuizButton({ courses }: CreateQuizButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [coursId, setCoursId] = useState("");
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [dureeMinutes, setDureeMinutes] = useState("20");
  const [bareme, setBareme] = useState("20");

  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [correctIndex, setCorrectIndex] = useState("0");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coursId || !titre.trim()) {
      toast.error("Veuillez sélectionner un cours et saisir le titre du quiz.");
      return;
    }

    const opts = [optionA.trim(), optionB.trim(), optionC.trim()].filter(
      Boolean,
    );
    if (!questionText.trim() || opts.length < 2) {
      toast.error(
        "Saisissez une question et au moins 2 propositions de réponse.",
      );
      return;
    }

    const parsedCorrect = Number(correctIndex);
    const safeCorrect =
      parsedCorrect >= 0 && parsedCorrect < opts.length ? parsedCorrect : 0;

    setSubmitting(true);
    try {
      await createAdminQuiz({
        coursId,
        titre: titre.trim(),
        description: description.trim() || undefined,
        dureeMinutes: Number(dureeMinutes) || 20,
        bareme: Number(bareme) || 20,
        questions: [
          {
            question: questionText.trim(),
            options: opts,
            correctIndex: safeCorrect,
          },
        ],
      });
      toast.success("Quiz créé et publié pour le cours.");
      setCoursId("");
      setTitre("");
      setDescription("");
      setQuestionText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setCorrectIndex("0");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la création du quiz.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="accent" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Créer un Quiz
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="create-quiz-title"
        hideCloseButton
      >
        <DialogHeader withCloseButton={false}>
          <DialogTitle
            id="create-quiz-title"
            className="flex items-center gap-2"
          >
            <HelpCircle className="h-4 w-4 text-accent" />
            Créer un Quiz évalué
          </DialogTitle>
          <DialogDescription>
            Définissez le cours, la durée, le barème et la question à choix multiples.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate}>
          <DialogBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quiz-cours">Cours concerné</Label>
                <Select
                  id="quiz-cours"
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
                <Label htmlFor="quiz-titre">Titre du Quiz</Label>
                <Input
                  id="quiz-titre"
                  placeholder="Ex. Quiz — Complexité algorithmique"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quiz-duree">Durée (minutes)</Label>
                <Input
                  id="quiz-duree"
                  type="number"
                  min={1}
                  max={240}
                  value={dureeMinutes}
                  onChange={(e) => setDureeMinutes(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quiz-bareme">Barème</Label>
                <Input
                  id="quiz-bareme"
                  type="number"
                  min={1}
                  max={100}
                  value={bareme}
                  onChange={(e) => setBareme(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-question">Question</Label>
              <Input
                id="quiz-question"
                placeholder="Ex. Quelle est la complexité d'une recherche dichotomique ?"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="quiz-opt-0">Choix 1</Label>
                <Input
                  id="quiz-opt-0"
                  placeholder="O(log n)"
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="quiz-opt-1">Choix 2</Label>
                <Input
                  id="quiz-opt-1"
                  placeholder="O(n)"
                  value={optionB}
                  onChange={(e) => setOptionB(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="quiz-opt-2">Choix 3 (optionnel)</Label>
                <Input
                  id="quiz-opt-2"
                  placeholder="O(n^2)"
                  value={optionC}
                  onChange={(e) => setOptionC(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quiz-correct">Bonne réponse</Label>
                <Select
                  id="quiz-correct"
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(e.target.value)}
                >
                  <option value="0">Choix 1</option>
                  <option value="1">Choix 2</option>
                  <option value="2">Choix 3</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quiz-desc">Consigne (optionnel)</Label>
                <Input
                  id="quiz-desc"
                  placeholder="Instructions rapides"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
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
            <Button type="submit" variant="accent" disabled={submitting}>
              {submitting && (
                <Loader2
                  aria-hidden="true"
                  className="mr-2 h-4 w-4 animate-spin"
                />
              )}
              Publier le Quiz
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}