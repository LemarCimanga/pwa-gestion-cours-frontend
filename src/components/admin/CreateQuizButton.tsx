"use client";

import { useEffect, useState } from "react";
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

  const [coursId, setCoursId] = useState(courses[0]?.id ?? "");
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [dureeMinutes, setDureeMinutes] = useState("20");
  const [bareme, setBareme] = useState("20");

  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [correctIndex, setCorrectIndex] = useState("0");

  useEffect(() => {
    if (!coursId && courses[0]?.id) {
      setCoursId(courses[0].id);
    }
  }, [coursId, courses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coursId || !titre.trim()) {
      toast.error("Veuillez selectionner un cours et saisir le titre du quiz.");
      return;
    }

    const rawOptions = [optionA.trim(), optionB.trim(), optionC.trim()];
    const filteredOptions = rawOptions.filter(Boolean);
    if (!questionText.trim() || filteredOptions.length < 2) {
      toast.error(
        "Saisissez une question et au moins 2 propositions de reponse.",
      );
      return;
    }

    const chosenRaw = rawOptions[Number(correctIndex)] ?? "";
    const mappedIndex = chosenRaw
      ? filteredOptions.indexOf(chosenRaw)
      : Number(correctIndex);
    const safeCorrect =
      mappedIndex >= 0 && mappedIndex < filteredOptions.length
        ? mappedIndex
        : 0;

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
            options: filteredOptions,
            correctIndex: safeCorrect,
          },
        ],
      });
      toast.success("Quiz cree et rattache au cours.");
      setCoursId(courses[0]?.id ?? "");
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
          : "Erreur lors de la creation du quiz.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="accent" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Creer un Quiz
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
            Creer un Quiz evalue
          </DialogTitle>
          <DialogDescription>
            Rattachez un quiz a un cours existant avec ses questions et reponses.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate}>
          <DialogBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quiz-cours">Cours concerne</Label>
                <Select
                  id="quiz-cours"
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
                <Label htmlFor="quiz-titre">Titre du Quiz</Label>
                <Input
                  id="quiz-titre"
                  placeholder="Ex. Quiz — Complexite algorithmique"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quiz-duree">Duree (minutes)</Label>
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
                <Label htmlFor="quiz-bareme">Bareme</Label>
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
                placeholder="Ex. Quelle est la complexite d'une recherche dichotomique ?"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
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
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="quiz-opt-1">Choix 2</Label>
                <Input
                  id="quiz-opt-1"
                  placeholder="O(n)"
                  value={optionB}
                  onChange={(e) => setOptionB(e.target.value)}
                  required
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
                <Label htmlFor="quiz-correct">Bonne reponse</Label>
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