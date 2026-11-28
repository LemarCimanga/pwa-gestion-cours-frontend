import { redirect } from "next/navigation";

import { AdminShell } from "@/components/layout/AdminShell";
import { useSessionServer } from "@/lib/auth/session-server";

interface LayoutProps {
  children: React.ReactNode;
}

/**
 * Layout de l'espace admin (PROF / STAFF).
 * - Verifie cote serveur que l'utilisateur est authentifie.
 * - Verifie que son role est PROF ou STAFF (sinon redirige).
 * - Si mustChangePassword, redirige vers /change-password.
 */
export default async function AdminLayout({ children }: LayoutProps) {
  const session = await useSessionServer();

  if (!session) {
    redirect("/login");
  }

  if (session.mustChangePassword) {
    redirect("/change-password");
  }

  if (session.role !== "PROF" && session.role !== "STAFF") {
    redirect(session.role === "STUDENT" ? "/student/dashboard" : "/login");
  }

  return (
    <AdminShell
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </AdminShell>
  );
}