"use client";

import { useTheme as useNextTheme } from "next-themes";
import { useEffect, useState } from "react";

import type { Theme } from "@/lib/constants";

/**
 * Wrapper autour de next-themes avec gestion du mounted.
 * Evite les erreurs d'hydratation : le theme n'est connu
 * qu'apres le mount cote client.
 *
 * Usage :
 *   const { theme, resolvedTheme, setTheme, toggleTheme, mounted } = useTheme();
 */
export function useTheme() {
  const { theme, resolvedTheme, setTheme, systemTheme } = useNextTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  /**
   * Bascule entre light et dark.
   * Si le theme courant est "system", on bascule depuis le resolvedTheme.
   */
  const toggleTheme = () => {
    const current = resolvedTheme ?? systemTheme ?? "light";
    setTheme(current === "dark" ? "light" : "dark");
  };

  return {
    theme: (theme ?? "system") as Theme,
    resolvedTheme: (resolvedTheme ?? "light") as "light" | "dark",
    systemTheme: (systemTheme ?? "light") as "light" | "dark",
    setTheme: (t: Theme) => setTheme(t),
    toggleTheme,
    mounted,
  };
}