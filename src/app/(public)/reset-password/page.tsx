import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "Reinitialisation du mot de passe",
};

function FormFallback() {
  return (
    <div className="space-y-4">
      <div className="h-10 animate-pulse rounded-md bg-surface-hover" />
      <div className="h-10 animate-pulse rounded-md bg-surface-hover" />
      <div className="h-10 animate-pulse rounded-md bg-surface-hover" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo showText={false} />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Nouveau mot de passe
          </h1>
          <p className="mt-2 text-sm text-muted">
            Choisissez un nouveau mot de passe pour votre compte.
          </p>
        </div>

        <div className="mt-8 rounded-lg border border-border bg-surface p-6 shadow-sm">
          <Suspense fallback={<FormFallback />}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}