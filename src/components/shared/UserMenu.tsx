"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";

import { ROUTES } from "@/lib/constants";
import { SETTINGS_HREF_BY_ROLE } from "@/lib/navigation";
import { cn } from "@/lib/utils/cn";

interface UserMenuProps {
  name: string;
  email: string;
  role: "STUDENT" | "PROF" | "STAFF";
}

const ROLE_LABELS: Record<UserMenuProps["role"], string> = {
  STUDENT: "Etudiant",
  PROF: "Professeur",
  STAFF: "Staff",
};

export function UserMenu({ name, email, role }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const initials = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore
    } finally {
      router.push(ROUTES.LOGIN);
      router.refresh();
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm",
          "transition-colors duration-fast ease-out hover:bg-surface-hover",
          "focus-visible:outline-none",
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials || <User className="h-4 w-4" />}
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="max-w-[140px] truncate text-sm font-medium text-foreground">
            {name}
          </span>
          <span className="text-xs text-muted">{ROLE_LABELS[role]}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted transition-transform duration-fast",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-md border border-border bg-surface-elevated shadow-lg"
        >
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium text-foreground">
              {name}
            </p>
            <p className="truncate text-xs text-muted">{email}</p>
          </div>

          <div className="p-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                router.push(SETTINGS_HREF_BY_ROLE[role]);
              }}
              className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm text-foreground transition-colors duration-fast hover:bg-surface-hover"
            >
              <Settings className="h-4 w-4 text-muted" />
              Parametres
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm text-danger transition-colors duration-fast hover:bg-danger/10"
            >
              <LogOut className="h-4 w-4" />
              Se deconnecter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}