import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fetchStudentCourses } from "@/lib/api/student";

export const metadata: Metadata = {
  title: "Mes cours",
};

export default async function StudentCoursesPage() {
  const courses = await fetchStudentCourses().catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes cours"
        description="Accédez à vos cours, déposez vos Travaux Pratiques (TP) en PDF et passez vos Quiz."
      />

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Aucun cours disponible"
          description="Vos cours apparaîtront ici dès validation de votre inscription."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card key={course.id} className="flex flex-col justify-between">
              <CardHeader>
                <p className="font-mono text-xs text-primary">{course.code}</p>
                <CardTitle className="text-base">{course.titre}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted line-clamp-2">
                  {course.description || "Cours inscrit au programme académique."}
                </p>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-xs text-muted">
                    {course.volumeHoraire ? `${course.volumeHoraire}h` : ""}
                  </span>
                  <Link href={`/student/courses/${course.id}`}>
                    <Button variant="outline" size="sm">
                      Ouvrir le cours
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}