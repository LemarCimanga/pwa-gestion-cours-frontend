"use client";

import { useEffect } from "react";

import { useTheme } from "@/lib/hooks/useTheme";

const THEME_COLOR_LIGHT = "#FAFAF9";
const THEME_COLOR_DARK = "#0C0A09";

/**
 * Synchronise <meta name="theme-color"> avec le theme resolu
 * sans detruire ni recreer inutilement la balise lors des cycles React.
 */
export function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (typeof document === "undefined") return;

    const targetColor =
      resolvedTheme === "dark" ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;

    const metas = Array.from(
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
    );

    const primaryMeta = metas[0];
    if (!primaryMeta) {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = targetColor;
      document.head.appendChild(meta);
      return;
    }

    primaryMeta.content = targetColor;

    for (let i = 1; i < metas.length; i += 1) {
      const dup = metas[i];
      if (dup && dup.parentNode) {
        dup.parentNode.removeChild(dup);
      }
    }
  }, [resolvedTheme]);

  return null;
}