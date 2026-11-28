"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, apiFetch } from "@/lib/api/client";
import { getCachedData, setCachedData } from "@/lib/offline/queue";

export interface CourseScheduleItem {
  id?: string;
  jourSemaine?: string;
  heureDebut?: string;
  heureFin?: string;
  salle?: { nom?: string } | string;
}

export interface StudentCourse {
  id: string;
  code?: string;
  titre?: string;
  title?: string;
  description?: string;
  volumeHoraire?: number;
  credits?: number;
  enseignant?: string;
  instructor?: string;
  semestre?: string;
  semester?: string;
  schedules?: CourseScheduleItem[];
  horaires?: CourseScheduleItem[];
  tps?: unknown[];
  quizzes?: unknown[];
}

interface CoursesApiResponse {
  courses?: StudentCourse[];
  modules?: StudentCourse[];
  data?: StudentCourse[];
}

const COURSES_CACHE_KEY = "student_courses_list_v1";

function normalizeCoursesResponse(raw: unknown): StudentCourse[] {
  if (Array.isArray(raw)) {
    return raw as StudentCourse[];
  }
  if (raw && typeof raw === "object") {
    const obj = raw as CoursesApiResponse;
    if (Array.isArray(obj.courses)) return obj.courses;
    if (Array.isArray(obj.modules)) return obj.modules;
    if (Array.isArray(obj.data)) return obj.data;
  }
  return [];
}

async function fetchStudentCoursesFromApi(): Promise<StudentCourse[]> {
  try {
    const res = await apiFetch<CoursesApiResponse | StudentCourse[]>(
      "/api/student/courses",
      { method: "GET" },
    );
    return normalizeCoursesResponse(res);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      const fallbackRes = await apiFetch<CoursesApiResponse | StudentCourse[]>(
        "/api/student/modules",
        { method: "GET" },
      );
      return normalizeCoursesResponse(fallbackRes);
    }
    throw err;
  }
}

function getCourseTitle(course: StudentCourse): string {
  return course.titre ?? course.title ?? "Cours sans titre";
}

function getCourseInstructor(course: StudentCourse): string | undefined {
  return course.enseignant ?? course.instructor;
}

function getCourseSemester(course: StudentCourse): string | undefined {
  return course.semestre ?? course.semester;
}

function getCourseSchedules(course: StudentCourse): CourseScheduleItem[] {
  if (Array.isArray(course.schedules) && course.schedules.length > 0) {
    return course.schedules;
  }
  if (Array.isArray(course.horaires) && course.horaires.length > 0) {
    return course.horaires;
  }
  return [];
}

function formatSchedule(item: CourseScheduleItem): string {
  const parts: string[] = [];
  if (item.jourSemaine) parts.push(item.jourSemaine);
  if (item.heureDebut || item.heureFin) {
    parts.push(`${item.heureDebut ?? "?"} - ${item.heureFin ?? "?"}`);
  }
  if (typeof item.salle === "string" && item.salle.trim()) {
    parts.push(item.salle);
  } else if (item.salle && typeof item.salle === "object" && item.salle.nom) {
    parts.push(item.salle.nom);
  }
  return parts.join(" · ");
}

export default function StudentModulesPage() {
  const [courses, setCourses] = useState<StudentCourse[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"api" | "cache" | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const loadCourses = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const cached = await getCachedData<StudentCourse[]>(COURSES_CACHE_KEY);
      if (cached && cached.length > 0) {
        setCourses(cached);
        setSource("cache");
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!cached || cached.length === 0) {
          setError(
            "Hors connexion : aucun cours en cache local pour le moment.",
          );
        }
        return;
      }

      const freshCourses = await fetchStudentCoursesFromApi();
      setCourses(freshCourses);
      setSource("api");
      await setCachedData(COURSES_CACHE_KEY, freshCourses);
    } catch (err) {
      const cachedFallback =
        await getCachedData<StudentCourse[]>(COURSES_CACHE_KEY);
      if (cachedFallback && cachedFallback.length > 0) {
        setCourses(cachedFallback);
        setSource("cache");
        setError(
          "Impossible de joindre le serveur : affichage de la version locale en cache.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Erreur lors du chargement des cours.",
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses(false);
  }, [loadCourses]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((course) => {
      const title = getCourseTitle(course).toLowerCase();
      const instructor = (getCourseInstructor(course) ?? "").toLowerCase();
      const semester = (getCourseSemester(course) ?? "").toLowerCase();
      return (
        title.includes(q) ||
        (course.code ?? "").toLowerCase().includes(q) ||
        instructor.includes(q) ||
        semester.includes(q)
      );
    });
  }, [courses, search]);

  return (
    <section className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mes Cours</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Cours actifs de votre classe, horaires, travaux pratiques et quiz.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
              isOnline
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            {isOnline ? "En ligne" : "Hors ligne"}
          </span>

          <button
            type="button"
            onClick={() => void loadCourses(true)}
            disabled={refreshing || !isOnline}
            className="rounded-lg border border-neutral-300 px-3.5 py-2 text-sm font-medium transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            {refreshing ? "Actualisation..." : "Actualiser"}
          </button>
        </div>
      </div>

      {source === "cache" && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
          Données chargées depuis le cache local (Dexie).
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
          {error}
        </div>
      )}

      <div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par titre, code, enseignant ou semestre..."
          aria-label="Rechercher un cours"
          className="w-full rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900"
        />
      </div>

      {loading && courses.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100 p-4 dark:border-neutral-800 dark:bg-neutral-900"
            />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700">
          Aucun cours trouvé.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const title = getCourseTitle(course);
            const instructor = getCourseInstructor(course);
            const semester = getCourseSemester(course);
            const schedules = getCourseSchedules(course);
            const tpCount = Array.isArray(course.tps) ? course.tps.length : 0;
            const quizCount = Array.isArray(course.quizzes)
              ? course.quizzes.length
              : 0;
            const volume = course.volumeHoraire ?? course.credits;

            return (
              <article
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                      {course.code || "COURS"}
                    </span>
                    {typeof volume === "number" && (
                      <span className="text-xs font-medium text-neutral-500">
                        {course.volumeHoraire !== undefined
                          ? `${course.volumeHoraire}h`
                          : `${course.credits} crédits`}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-semibold leading-snug">
                    {title}
                  </h2>

                  {course.description && (
                    <p className="line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">
                      {course.description}
                    </p>
                  )}

                  {schedules.length > 0 && (
                    <ul className="space-y-1 pt-1 text-xs text-neutral-600 dark:text-neutral-300">
                      {schedules.map((sch, idx) => (
                        <li
                          key={sch.id ?? idx}
                          className="rounded bg-neutral-50 px-2.5 py-1 dark:bg-neutral-800/70"
                        >
                          {formatSchedule(sch)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {instructor || "Enseignant non précisé"}
                    </span>
                    {semester && <span>{semester}</span>}
                  </div>

                  <div className="flex items-center gap-3 font-medium text-neutral-700 dark:text-neutral-300">
                    <span>{tpCount} TP</span>
                    <span>·</span>
                    <span>{quizCount} Quiz</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}