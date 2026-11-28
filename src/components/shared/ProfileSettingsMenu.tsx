"use client";

import Link from "next/link";
import { Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SETTINGS_HREF_BY_ROLE } from "@/lib/navigation";
import type { Role } from "@/lib/constants";

interface ProfileSettingsMenuProps {
  role?: Role | string;
  label?: string;
}

export function ProfileSettingsMenu({
  role = "PROF",
  label = "Paramètres",
}: ProfileSettingsMenuProps) {
  const normalizedRole: Role =
    role === "STUDENT" ? "STUDENT" : role === "STAFF" ? "STAFF" : "PROF";

  const settingsHref = SETTINGS_HREF_BY_ROLE[normalizedRole];

  return (
    <Link href={settingsHref} className="inline-flex">
      <Button type="button" variant="ghost" size="sm" className="gap-2">
        <Settings className="h-4 w-4 text-primary" />
        <span>{label}</span>
      </Button>
    </Link>
  );
}