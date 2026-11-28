import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "Changement de mot de passe",
};

export default function ChangePasswordPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo showText={false} />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Changement de mot de passe
          </h1>
          <p className="mt-2 text-sm text-muted">
            Pour votre securite, vous devez definir un nouveau mot de passe
            avant de continuer.
          </p>
        </div>

        <div className="mt-8 rounded-lg border border-border bg-surface p-6 shadow-sm">
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}