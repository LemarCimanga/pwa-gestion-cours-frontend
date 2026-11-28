"use client";

import { Menu } from "lucide-react";

import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserMenu } from "@/components/layout/UserMenu";

interface TopbarProps {
  user: {
    name: string;
    email: string;
    role: "STUDENT" | "PROF" | "STAFF";
  };
  onMenuClick?: () => void;
}

/**
 * Barre superieure : logo, bouton menu mobile, toggle theme, menu utilisateur.
 * Le bouton menu n'apparait qu'en mobile (lg:hidden).
 */
export function Topbar({ user, onMenuClick }: TopbarProps) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-md lg:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Ouvrir le menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground transition-colors duration-fast hover:bg-surface-hover focus-visible:outline-none lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="lg:hidden">
        <Logo showText={false} />
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserMenu {...user} />
      </div>
    </header>
  );
}