"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

import { ROUTES } from "@/lib/constants";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Log cote client (a brancher plus tard sur un service de monitoring)
    console.error("Unhandled error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
          <AlertTriangle className="h-7 w-7 text-danger" />
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Une erreur est survenue
        </h1>
        <p className="mt-3 text-base text-muted">
          Quelque chose s&apos;est mal passe. Vous pouvez reessayer ou revenir a
          l&apos;accueil.
        </p>

        {error.digest && (
          <p className="mt-2 font-mono text-xs text-subtle">
            Reference : {error.digest}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors duration-base ease-out hover:bg-primary-hover"
          >
            <RefreshCw className="h-4 w-4" />
            Reessayer
          </button>
          <Link
            href={ROUTES.LOGIN}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors duration-base ease-out hover:bg-surface-hover"
          >
            <Home className="h-4 w-4" />
            Retour a l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}