import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export const metadata: Metadata = {
  title: "Inscription etudiant",
};

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo showText={false} variant="full" />
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            Inscription Etudiant
          </h1>
          <p className="mt-1 text-sm text-muted">
            Creez votre compte pour rejoindre votre promotion
          </p>
        </div>

        <div className="mt-5 rounded-lg border border-border bg-surface p-6 shadow-sm">
          <RegisterForm />
        </div>
      </div>
    </main>
  );
}