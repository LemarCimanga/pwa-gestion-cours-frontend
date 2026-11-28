"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Search } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toggleAdminCourse, type AdminCourse } from "@/lib/api/admin";

type Filter = "ALL" | "ACTIVE" | "INACTIVE";

interface CoursesTableProps {
  courses: AdminCourse[];
}

export function CoursesTable({ courses }: CoursesTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (filter === "ACTIVE" && !c.isActive) return false;
      if (filter === "INACTIVE" && c.isActive) return false;
      if (!q) return true;
      const haystack = [c.titre, c.code, c.classe?.nom]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [courses, search, filter]);

  const handleToggle = async (course: AdminCourse) => {
    setTogglingId(course.id);
    try {
      await toggleAdminCourse(course.id, !course.isActive);
      toast.success(
        course.isActive ? "Cours desactive." : "Cours active.",
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur lors du changement.",
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Rechercher un cours..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as Filter)}
          defaultValue="ALL"
        >
          <TabsList aria-label="Filtrer les cours">
            <TabsTrigger value="ALL">Tous</TabsTrigger>
            <TabsTrigger value="ACTIVE">Actifs</TabsTrigger>
            <TabsTrigger value="INACTIVE">Inactifs</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Aucun cours"
          description="Commencez par creer un cours pour une classe."
        />
      ) : (
        <Table className="rounded-md border border-border bg-surface">
          <TableHeader>
            <TableRow>
              <TableHead>Cours</TableHead>
              <TableHead>Classe</TableHead>
              <TableHead>Volume</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableEmpty colSpan={5}>
                Aucun resultat pour cette recherche.
              </TableEmpty>
            ) : (
              filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{c.titre}</p>
                    <p className="font-mono text-xs text-muted">{c.code}</p>
                  </TableCell>
                  <TableCell className="text-muted">
                    {c.classe?.nom ?? "-"}
                  </TableCell>
                  <TableCell className="text-muted">
                    {c.volumeHoraire ? `${c.volumeHoraire}h` : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? "success" : "outline"}>
                      {c.isActive ? "Actif" : "Inactif"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(c)}
                      disabled={togglingId === c.id}
                    >
                      {togglingId === c.id
                        ? "Chargement..."
                        : c.isActive
                          ? "Desactiver"
                          : "Activer"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}