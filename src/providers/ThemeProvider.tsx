"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

import { THEME_STORAGE_KEY } from "@/lib/constants";

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * Provider de theme (light / dark / system).
 * - Persiste le choix dans localStorage sous THEME_STORAGE_KEY.
 * - Applique la classe `dark` sur <html> via next-themes.
 * - Respecte prefers-color-scheme en mode "system".
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
    >
      {children}
    </NextThemesProvider>
  );
}