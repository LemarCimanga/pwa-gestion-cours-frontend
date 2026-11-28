"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";
import { type Role } from "@/lib/constants";
import { NAV_BY_ROLE } from "@/lib/navigation";

interface MobileNavProps {
  role: Role;
}

/**
 * Navigation mobile : barre fixe en bas de l'ecran.
 * Affiche les 5 premiers items du role courant.
 * Complementaire de la Sidebar qui reste accessible via le burger.
 */
export function MobileNav({ role }: MobileNavProps) {
  const pathname = usePathname();

  // On prend les items de la premiere section (les plus importants)
  const items = NAV_BY_ROLE[role][0]?.items ?? [];
  const visibleItems = items.slice(0, 5);

  if (visibleItems.length === 0) return null;

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <ul className="flex items-center justify-around">
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href + "/"));
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium",
                  "transition-colors duration-fast ease-out",
                  isActive
                    ? "text-primary"
                    : "text-muted hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    isActive ? "text-primary" : "text-subtle",
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}