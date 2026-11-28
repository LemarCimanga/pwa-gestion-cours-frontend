"use client";

import { WifiOff } from "lucide-react";

import { useOnlineStatus } from "@/lib/hooks/useOnlineStatus";
import { cn } from "@/lib/utils/cn";

interface OfflineBannerProps {
  className?: string;
}

/**
 * Banniere qui s'affiche quand l'utilisateur est hors ligne.
 * Se cache automatiquement au retour de la connexion.
 */
export function OfflineBanner({ className }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-2 text-sm text-warning",
        className,
      )}
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>
        <strong className="font-semibold">Mode hors ligne.</strong> Vos actions
        seront synchronisees au retour de la connexion.
      </span>
    </div>
  );
}