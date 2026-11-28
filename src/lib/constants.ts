/**
 * Constantes globales du front-end
 * CET/RDC - Cercle d'Élite Technologique
 */

// ---------- Application ----------
export const APP_NAME = "CET/RDC - Cercle d'Élite Technologique";
export const APP_SHORT_NAME = "CET/RDC";
export const APP_DESCRIPTION =
  "Plateforme PWA de gestion des cours - Cercle d'Élite Technologique, République Démocratique du Congo";

// ---------- API ----------
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
export const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

// ---------- Roles ----------
export const ROLES = {
  STUDENT: "STUDENT",
  PROF: "PROF",
  STAFF: "STAFF",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

// ---------- Routes front ----------
export const ROUTES = {
  // Public
  LOGIN: "/login",
  REGISTER: "/register",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",

  // Auth commun
  CHANGE_PASSWORD: "/change-password",

  // Etudiant (prefixe /student pour eviter le conflit de routes paralleles)
  STUDENT: {
    DASHBOARD: "/student/dashboard",
    COURSES: "/student/courses",
    SCHEDULE: "/student/schedule",
    ATTENDANCE: "/student/attendance",
    MESSAGES: "/student/messages",
    SETTINGS: "/student/settings",
  },

  // Admin
  ADMIN: {
    DASHBOARD: "/admin/dashboard",
    STUDENTS: "/admin/students",
    CLASSES: "/admin/classes",
    ROOMS: "/admin/rooms",
    COURSES: "/admin/courses",
    SCHEDULES: "/admin/schedules",
    GRADES: "/admin/grades",
    ATTENDANCES: "/admin/attendances",
    COMMUNICATIONS_GLOBAL: "/admin/communications/global",
    COMMUNICATIONS_INDIVIDUAL: "/admin/communications/individual",
    YEARS: "/admin/years",
    AUDIT_LOGS: "/admin/audit-logs",
  },
} as const;

// ---------- Statuts etudiants ----------
export const INSCRIPTION_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export type InscriptionStatus =
  (typeof INSCRIPTION_STATUS)[keyof typeof INSCRIPTION_STATUS];

// ---------- Statuts de presence ----------
export const ATTENDANCE_STATUS = {
  PRESENT: "PRESENT",
  LATE: "LATE",
  ABSENT: "ABSENT",
  JUSTIFIED: "JUSTIFIED",
} as const;

export type AttendanceStatus =
  (typeof ATTENDANCE_STATUS)[keyof typeof ATTENDANCE_STATUS];

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  LATE: "Retard",
  ABSENT: "Absent",
  JUSTIFIED: "Justifie",
};

// ---------- Statuts de TP ----------
export const TP_STATUS = {
  PUBLISHED: "PUBLISHED",
  IN_PROGRESS: "IN_PROGRESS",
  CORRECTED: "CORRECTED",
  GRADE_AVAILABLE: "GRADE_AVAILABLE",
} as const;

export type TpStatus = (typeof TP_STATUS)[keyof typeof TP_STATUS];

export const TP_STATUS_LABELS: Record<TpStatus, string> = {
  PUBLISHED: "Publie",
  IN_PROGRESS: "En cours",
  CORRECTED: "Corrige",
  GRADE_AVAILABLE: "Cote disponible",
};

// ---------- Jours de la semaine ----------
export const WEEKDAYS = [
  { value: 1, label: "Lundi", short: "Lun" },
  { value: 2, label: "Mardi", short: "Mar" },
  { value: 3, label: "Mercredi", short: "Mer" },
  { value: 4, label: "Jeudi", short: "Jeu" },
  { value: 5, label: "Vendredi", short: "Ven" },
  { value: 6, label: "Samedi", short: "Sam" },
  { value: 0, label: "Dimanche", short: "Dim" },
] as const;

// ---------- Duree de visibilite des cotes (cotes ephemeres) ----------
export const GRADE_VISIBILITY = {
  MIN_HOURS: 1,
  MAX_HOURS: 24,
  DEFAULT_HOURS: 24,
} as const;

// ---------- Pagination ----------
export const DEFAULT_PAGE_SIZE = 20;
export const AUDIT_LOGS_LIMIT = 50;

// ---------- Notifications ----------
export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

// ---------- Theme ----------
export const THEME_STORAGE_KEY = "cet-rdc-theme";
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];