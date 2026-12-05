"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

import { Logo } from "@/components/layout/Logo";
import { cn } from "@/lib/utils/cn";
import { APP_SHORT_NAME, type Role } from "@/lib/constants";
import { NAV_BY_ROLE } from "@/lib/navigation";

interface SidebarProps {
  role: Role;
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ role, open = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const sections = NAV_BY_ROLE[role] ?? [];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 backdrop lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface",
          "transition-transform duration-slow ease-out",
          "lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground transition-colors duration-fast hover:bg-surface-hover lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav
          aria-label="Navigation principale"
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          {sections.map((section, idx) => (
            <div
              key={section.title ?? `section-${idx}`}
              className={cn(idx > 0 && "mt-6")}
            >
              {section.title && (
                <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-subtle">
                  {section.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/" &&
                      pathname.startsWith(item.href + "/"));
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium",
                          "transition-colors duration-fast ease-out",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted hover:bg-surface-hover hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive
                              ? "text-primary"
                              : "text-subtle group-hover:text-foreground",
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border px-4 py-3">
          <p className="text-xs text-subtle">
            &copy; {new Date().getFullYear()} {APP_SHORT_NAME}
          </p>
        </div>
      </aside>
    </>
  );
}