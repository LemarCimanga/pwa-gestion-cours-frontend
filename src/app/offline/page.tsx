import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Hors ligne",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <Logo showText={false} variant="full" />

        <div className="mt-6 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-warning/10">
            <WifiOff className="h-7 w-7 text-warning" />
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
          Vous etes hors ligne
        </h1>
        <p className="mt-2 text-sm text-muted">
          Pas de connexion internet. Verifiez votre reseau et reessayez.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={ROUTES.LOGIN}>
            <Button variant="primary" size="lg" className="w-full">
              Reessayer
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}