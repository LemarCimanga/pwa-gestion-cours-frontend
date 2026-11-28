import Link from "next/link";
import { Home, Search } from "lucide-react";

import { ROUTES } from "@/lib/constants";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <p className="font-mono text-sm font-medium uppercase tracking-widest text-muted">
          404
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Page introuvable
        </h1>
        <p className="mt-4 text-base text-muted">
          La page que vous recherchez n&apos;existe pas ou a ete deplacee.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={ROUTES.LOGIN}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors duration-base ease-out hover:bg-primary-hover"
          >
            <Home className="h-4 w-4" />
            Retour a l&apos;accueil
          </Link>
          <Link
            href={ROUTES.LOGIN}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-colors duration-base ease-out hover:bg-surface-hover"
          >
            <Search className="h-4 w-4" />
            Se connecter
          </Link>
        </div>
      </div>
    </main>
  );
}