import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "Mot de passe oublie",
};

export default function ForgotPasswordPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo showText={false} />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Mot de passe oublie
          </h1>
          <p className="mt-2 text-sm text-muted">
            Saisissez votre email. Nous vous enverrons un lien pour
            reinitialiser votre mot de passe.
          </p>
        </div>

        <div className="mt-8 rounded-lg border border-border bg-surface p-6 shadow-sm">
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}