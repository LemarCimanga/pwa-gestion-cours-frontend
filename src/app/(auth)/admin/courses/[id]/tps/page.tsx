"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileCode2, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createAdminTp,
  fetchAdminTps,
  type AdminTp,
} from "@/lib/api/admin";

interface CourseTpsPageProps {
  params: Promise<{ id: string }>;
}

export default function AdminCourseTpsPage({ params }: CourseTpsPageProps) {
  const { id: courseId } = use(params);
  const router = useRouter();

  const [tps, setTps] = useState<AdminTp[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [dateLimite, setDateLimite] = useState("");
  const [ressourceUrl, setRessourceUrl] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminTps()
      .then((all) => {
        if (!active) return;
        const filtered = all.filter(
          (tp) => tp.coursId === courseId || tp.cours?.id === courseId,
        );
        setTps(filtered);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const handleCreateTp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim()) {
      toast.error("Veuillez saisir le titre du TP.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminTp({
        coursId: courseId,
        titre: titre.trim(),
        description: description.trim() || undefined,
        dateLimite: dateLimite || undefined,
        ressourceUrl: ressourceUrl.trim() || undefined,
      });
      setTps((prev) => [created, ...prev]);
      setTitre("");
      setDescription("");
      setDateLimite("");
      setRessourceUrl("");
      toast.success("TP déposé pour ce cours.");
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
    <div className="space-y-6">
      <PageHeader
        title="Travaux Pratiques (TP) du cours"
        description={`Cours #${courseId} — dépôt des sujets et suivi des TP.`}
        action={
          <Link href="/admin/courses">
            <Button type="button" variant="outline">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Retour aux cours
            </Button>
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-primary" />
            Nouveau TP pour ce cours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateTp} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tp-titre">Titre du TP</Label>
                <Input
                  id="tp-titre"
                  placeholder="Ex. TP 1 — Requêtes SQL & Jointures"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tp-deadline">Date limite</Label>
                <Input
                  id="tp-deadline"
                  type="datetime-local"
                  value={dateLimite}
                  onChange={(e) => setDateLimite(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tp-url">Lien sujet / ressource (optionnel)</Label>
              <Input
                id="tp-url"
                type="url"
                placeholder="https://..."
                value={ressourceUrl}
                onChange={(e) => setRessourceUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tp-description">Consignes</Label>
              <textarea
                id="tp-description"
                rows={4}
                placeholder="Décrivez les consignes et le rendu attendu..."
                className="flex w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-fast placeholder:text-subtle focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting && (
                  <Loader2
                    aria-hidden="true"
                    className="mr-2 h-4 w-4 animate-spin"
                  />
                )}
                Publier le TP
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement des TP...
        </div>
      ) : tps.length === 0 ? (
        <EmptyState
          icon={FileCode2}
          title="Aucun TP pour ce cours"
          description="Utilisez le formulaire ci-dessus pour déposer un premier TP."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Échéance</TableHead>
              <TableHead>Ressource</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tps.map((tp) => (
              <TableRow key={tp.id}>
                <TableCell>
                  <p className="font-medium text-foreground">{tp.titre}</p>
                  {tp.description && (
                    <p className="text-xs text-muted line-clamp-1">
                      {tp.description}
                    </p>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted">
                  {tp.dateLimite ?? "—"}
                </TableCell>
                <TableCell>
                  {tp.ressourceUrl ? (
                    <Badge variant="info">Lien joint</Badge>
                  ) : (
                    <span className="text-xs text-muted">Texte</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}