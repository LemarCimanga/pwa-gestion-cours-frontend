"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileUp,
  HelpCircle,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  fetchStudentCourseDetail,
  submitStudentQuiz,
  submitStudentTp,
  type StudentCourseDetail,
} from "@/lib/api/student";

interface StudentCourseDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function StudentCourseDetailPage({
  params,
}: StudentCourseDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();

  const [course, setCourse] = useState<StudentCourseDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [tpSubmissions, setTpSubmissions] = useState<
    Record<string, { commentaire: string; pdfFile: File | null }>
  >({});
  const [submittingTpId, setSubmittingTpId] = useState<string | null>(null);

  const [quizAnswers, setQuizAnswers] = useState<
    Record<string, Record<number, number>>
  >({});
  const [submittingQuizId, setSubmittingQuizId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchStudentCourseDetail(id)
      .then((data) => {
        if (active) setCourse(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleSelectStudentPdf = (tpId: string, file: File | null) => {
    if (!file) {
      setTpSubmissions((prev) => ({
        ...prev,
        [tpId]: {
          commentaire: prev[tpId]?.commentaire ?? "",
          pdfFile: null,
        },
      }));
      return;
    }
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error(
        "Seuls les fichiers au format PDF sont acceptés pour le dépôt.",
      );
      return;
    }
    setTpSubmissions((prev) => ({
      ...prev,
      [tpId]: {
        commentaire: prev[tpId]?.commentaire ?? "",
        pdfFile: file,
      },
    }));
  };

  const handleSubmitTp = async (tpId: string) => {
    const draft = tpSubmissions[tpId] ?? { commentaire: "", pdfFile: null };
    if (!draft.pdfFile) {
      toast.error(
        "Veuillez joindre votre fichier PDF avant de déposer le TP.",
      );
      return;
    }

    setSubmittingTpId(tpId);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Lecture PDF impossible."));
        reader.onerror = () => reject(new Error("Erreur de lecture du PDF."));
        reader.readAsDataURL(draft.pdfFile!);
      });

      await submitStudentTp({
        tpId,
        commentaire: draft.commentaire.trim() || undefined,
        fichierNom: draft.pdfFile.name,
        fichierPdfBase64: dataUrl,
      });

      toast.success(`TP déposé avec le PDF « ${draft.pdfFile.name} ».`);
      setTpSubmissions((prev) => ({
        ...prev,
        [tpId]: { commentaire: "", pdfFile: null },
      }));
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors du dépôt du TP.",
      );
    } finally {
      setSubmittingTpId(null);
    }
  };

  const handleSubmitQuiz = async (quizId: string) => {
    const reponses = quizAnswers[quizId] ?? {};
    setSubmittingQuizId(quizId);
    try {
      await submitStudentQuiz({ quizId, reponses });
      toast.success("Quiz soumis avec succès.");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erreur lors de la soumission du quiz.",
      );
    } finally {
      setSubmittingQuizId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement du cours...
      </div>
    );
  }

  const tps = course?.tps ?? [];
  const quizzes = course?.quizzes ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={course ? `${course.code} — ${course.titre}` : `Cours #${id}`}
        description={
          course?.description || "Travaux pratiques et quiz du cours."
        }
        action={
          <Link href="/student/courses">
            <Button type="button" variant="outline">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Mes cours
            </Button>
          </Link>
        }
      />

      <div className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <FileUp className="h-5 w-5 text-primary" />
          Travaux Pratiques (TP)
        </h2>

        {tps.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-muted">
              Aucun TP publié pour ce cours pour l&apos;instant.
            </CardContent>
          </Card>
        ) : (
          tps.map((tp) => {
            const draft = tpSubmissions[tp.id] ?? {
              commentaire: "",
              pdfFile: null,
            };
            return (
              <Card key={tp.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{tp.titre}</CardTitle>
                    {tp.dateLimite && (
                      <p className="font-mono text-xs text-muted">
                        Échéance : {tp.dateLimite}
                      </p>
                    )}
                  </div>
                  {tp.soumis ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Déposé
                    </Badge>
                  ) : (
                    <Badge variant="outline">À déposer</Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {tp.description && (
                    <p className="text-sm text-foreground/90 whitespace-pre-line">
                      {tp.description}
                    </p>
                  )}
                  {(tp.ressourceUrl || tp.ressourcePdfBase64) && (
                    <a
                      href={tp.ressourcePdfBase64 ?? tp.ressourceUrl ?? "#"}
                      download={tp.ressourceNomFichier ?? `${tp.titre}.pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs text-primary hover:underline"
                    >
                      Télécharger / Ouvrir le PDF du TP
                      {tp.ressourceNomFichier
                        ? ` (${tp.ressourceNomFichier})`
                        : ""}
                    </a>
                  )}

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor={`tp-pdf-${tp.id}`}>
                        Votre fichier TP (PDF obligatoire)
                      </Label>
                      <Input
                        id={`tp-pdf-${tp.id}`}
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) =>
                          handleSelectStudentPdf(
                            tp.id,
                            e.target.files?.[0] ?? null,
                          )
                        }
                      />
                      {draft.pdfFile && (
                        <p className="font-mono text-xs text-primary">
                          Fichier sélectionné : {draft.pdfFile.name} (
                          {Math.max(1, Math.round(draft.pdfFile.size / 1024))}{" "}
                          Ko)
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`tp-comment-${tp.id}`}>
                        Commentaire avant le dépôt
                      </Label>
                      <textarea
                        id={`tp-comment-${tp.id}`}
                        rows={3}
                        placeholder="Ajoutez un commentaire pour l'enseignant avant de déposer votre PDF..."
                        className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                        value={draft.commentaire}
                        onChange={(e) =>
                          setTpSubmissions((prev) => ({
                            ...prev,
                            [tp.id]: { ...draft, commentaire: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={submittingTpId === tp.id}
                      onClick={() => handleSubmitTp(tp.id)}
                    >
                      {submittingTpId === tp.id ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Déposer le PDF et le commentaire
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <div className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <HelpCircle className="h-5 w-5 text-accent" />
          Quiz du cours
        </h2>

        {quizzes.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-muted">
              Aucun quiz disponible pour ce cours pour l&apos;instant.
            </CardContent>
          </Card>
        ) : (
          quizzes.map((quiz) => {
            const selectedMap = quizAnswers[quiz.id] ?? {};
            return (
              <Card key={quiz.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{quiz.titre}</CardTitle>
                    <p className="font-mono text-xs text-muted">
                      {quiz.dureeMinutes ? `${quiz.dureeMinutes} min` : "Quiz"}
                      {quiz.bareme ? ` • Barème /${quiz.bareme}` : ""}
                    </p>
                  </div>
                  {quiz.soumis && (
                    <Badge variant="success">
                      Soumis
                      {quiz.noteObtenue !== null &&
                      quiz.noteObtenue !== undefined
                        ? ` (${quiz.noteObtenue})`
                        : ""}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {(quiz.questions ?? []).map((q, qIdx) => (
                    <div
                      key={q.id ?? qIdx}
                      className="space-y-2 rounded-md border border-border p-3"
                    >
                      <p className="text-sm font-medium text-foreground">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className="flex cursor-pointer items-center gap-2 text-sm text-foreground/90"
                          >
                            <input
                              type="radio"
                              name={`quiz-${quiz.id}-q-${qIdx}`}
                              checked={selectedMap[qIdx] === optIdx}
                              onChange={() =>
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [quiz.id]: {
                                    ...(prev[quiz.id] ?? {}),
                                    [qIdx]: optIdx,
                                  },
                                }))
                              }
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      disabled={submittingQuizId === quiz.id || !!quiz.soumis}
                      onClick={() => handleSubmitQuiz(quiz.id)}
                    >
                      {submittingQuizId === quiz.id && (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      )}
                      {quiz.soumis ? "Quiz déjà soumis" : "Valider le Quiz"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}