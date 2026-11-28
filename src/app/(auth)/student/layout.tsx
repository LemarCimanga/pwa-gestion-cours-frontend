import { redirect } from "next/navigation";

import { StudentShell } from "@/components/layout/StudentShell";
import { useSessionServer } from "@/lib/auth/session-server";

interface LayoutProps {
  children: React.ReactNode;
}

/**
 * Layout de l'espace etudiant.
 * - Verifie cote serveur que l'utilisateur est authentifie.
 * - Verifie que son role est STUDENT (sinon redirige).
 * - Si mustChangePassword, redirige vers /change-password.
 */
export default async function StudentLayout({ children }: LayoutProps) {
  const session = await useSessionServer();

  if (!session) {
    redirect("/login");
  }

  if (session.mustChangePassword) {
    redirect("/change-password");
  }

  if (session.role !== "STUDENT") {
    redirect(session.role === "PROF" || session.role === "STAFF" ? "/admin/dashboard" : "/login");
  }

  return (
    <StudentShell
      user={{
        name: session.name,
        email: session.email,
        role: "STUDENT",
      }}
    >
      {children}
    </StudentShell>
  );
}