import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/LoginForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Connexion",
};

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Logo showText={false} variant="full" />
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            Plateforme Academique
          </h1>
          <p className="mt-1 text-sm text-muted">
            Accedez a votre espace d&apos;apprentissage
          </p>
        </div>

        <div className="mt-5 rounded-lg border border-border bg-surface p-6 shadow-sm">
          <LoginForm />
        </div>

        <div className="mt-5 text-center text-sm text-muted">
          <Link
            href={ROUTES.FORGOT_PASSWORD}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Mot de passe oublie ?
          </Link>
          <p className="mt-3">
            Pas encore de compte ?{" "}
            <Link
              href={ROUTES.REGISTER}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Creer un compte etudiant
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}