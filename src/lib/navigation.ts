import {
  Award,
  BookOpen,
  Calendar,
  ClipboardCheck,
  DoorOpen,
  FileText,
  FileUp,
  GraduationCap,
  Home,
  LayoutDashboard,
  Mail,
  MessageSquare,
  School,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import { ROUTES, type Role } from "@/lib/constants";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const SETTINGS_HREF_BY_ROLE: Record<Role, string> = {
  STUDENT: ROUTES.STUDENT.SETTINGS,
  PROF: "/admin/settings",
  STAFF: "/admin/settings",
};

const STUDENT_NAV: NavSection[] = [
  {
    items: [
      { label: "Tableau de bord", href: ROUTES.STUDENT.DASHBOARD, icon: Home },
      { label: "Cours", href: ROUTES.STUDENT.COURSES, icon: BookOpen },
      { label: "Cotes", href: "/student/grades", icon: Award },
      { label: "Horaire", href: ROUTES.STUDENT.SCHEDULE, icon: Calendar },
      {
        label: "Presences",
        href: ROUTES.STUDENT.ATTENDANCE,
        icon: ClipboardCheck,
      },
      { label: "Messages", href: ROUTES.STUDENT.MESSAGES, icon: MessageSquare },
      {
        label: "Parametres",
        href: SETTINGS_HREF_BY_ROLE.STUDENT,
        icon: Settings,
      },
    ],
  },
];

const ADMIN_NAV: NavSection[] = [
  {
    title: "Vue d'ensemble",
    items: [
      {
        label: "Tableau de bord",
        href: ROUTES.ADMIN.DASHBOARD,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Gestion",
    items: [
      { label: "Etudiants", href: ROUTES.ADMIN.STUDENTS, icon: Users },
      { label: "Classes", href: ROUTES.ADMIN.CLASSES, icon: School },
      { label: "Salles", href: ROUTES.ADMIN.ROOMS, icon: DoorOpen },
      { label: "Cours", href: ROUTES.ADMIN.COURSES, icon: BookOpen },
      { label: "Horaires", href: ROUTES.ADMIN.SCHEDULES, icon: Calendar },
    ],
  },
  {
    title: "Pedagogie",
    items: [
      { label: "Cotes", href: ROUTES.ADMIN.GRADES, icon: GraduationCap },
      {
        label: "TP & Quiz",
        href: "/admin/evaluations-tp-quiz",
        icon: FileUp,
      },
      {
        label: "Presences",
        href: ROUTES.ADMIN.ATTENDANCES,
        icon: ClipboardCheck,
      },
      {
        label: "Communiques",
        href: ROUTES.ADMIN.COMMUNICATIONS_GLOBAL,
        icon: Mail,
      },
      {
        label: "Messages",
        href: ROUTES.ADMIN.COMMUNICATIONS_INDIVIDUAL,
        icon: MessageSquare,
      },
    ],
  },
  {
    title: "Systeme",
    items: [
      { label: "Annee academique", href: ROUTES.ADMIN.YEARS, icon: FileText },
      { label: "Journal d'audit", href: ROUTES.ADMIN.AUDIT_LOGS, icon: Shield },
      {
        label: "Parametres",
        href: SETTINGS_HREF_BY_ROLE.PROF,
        icon: Settings,
      },
    ],
  },
];

export const NAV_BY_ROLE: Record<Role, NavSection[]> = {
  STUDENT: STUDENT_NAV,
  PROF: ADMIN_NAV,
  STAFF: ADMIN_NAV,
};