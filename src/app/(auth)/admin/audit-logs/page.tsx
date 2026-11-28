"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, FileText, Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchAuditLogs, type AdminAuditLog } from "@/lib/api/admin";

const PAGE_SIZE = 20;

export default function AdminAuditLogsPage() {
  const [compte, setCompte] = useState("");
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const res = await fetchAuditLogs({
          compte,
          action,
          date,
          page: targetPage,
          pageSize: PAGE_SIZE,
        });
        setLogs(res.items);
        setTotal(res.total);
        setPage(res.page);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : "Impossible de charger le journal d'audit.",
        );
      } finally {
        setLoading(false);
      }
    },
    [compte, action, date],
  );

  useEffect(() => {
    loadLogs(1);
  }, [loadLogs]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal d'audit"
        description="Tracez les actions administratives et académiques par compte, action ou date."
      />

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleFilterSubmit}
            className="grid gap-4 sm:grid-cols-4 sm:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="audit-compte">Compte / Acteur</Label>
              <Input
                id="audit-compte"
                placeholder="Ex. prof@cabinet.test"
                value={compte}
                onChange={(e) => setCompte(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="audit-action">Action</Label>
              <Input
                id="audit-action"
                placeholder="Ex. PUBLISH_GRADE, CLOSE_YEAR"
                value={action}
                onChange={(e) => setAction(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="audit-date">Date</Label>
              <Input
                id="audit-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" variant="primary" className="w-full">
                <Search className="mr-1.5 h-4 w-4" />
                Filtrer
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCompte("");
                  setAction("");
                  setDate("");
                }}
              >
                Réinitialiser
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" />
          Chargement des journaux d&apos;audit...
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Aucun log d'audit"
          description="Aucune entrée ne correspond aux filtres sélectionnés."
        />
      ) : (
        <>
          <Table className="rounded-md border border-border bg-surface">
            <TableHeader>
              <TableRow>
                <TableHead>Date / Heure</TableHead>
                <TableHead>Compte</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Cible / Détails</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableEmpty colSpan={4}>Aucune entrée.</TableEmpty>
              ) : (
                logs.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs text-muted">
                      {entry.createdAt}
                    </TableCell>
                    <TableCell className="text-sm">
                      <p className="font-medium text-foreground">
                        {entry.actorEmail ?? entry.acteur ?? "—"}
                      </p>
                      {entry.actorRole && (
                        <p className="text-xs text-muted">{entry.actorRole}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {entry.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted">
                      {entry.cible ? `${entry.cible} — ` : ""}
                      {entry.details ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between text-sm text-muted">
            <span>
              Page {page} sur {totalPages} ({total} entrée{total > 1 ? "s" : ""})
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => loadLogs(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => loadLogs(page + 1)}
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}