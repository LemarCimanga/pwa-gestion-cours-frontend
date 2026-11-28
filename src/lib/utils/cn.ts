import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Fusionne des classes Tailwind de maniere intelligente.
 * clsx : filtre les falsy (false, null, undefined, "")
 * twMerge : resout les conflits (ex: "p-2 p-4" -> "p-4")
 *
 * Usage :
 *   cn("px-4 py-2", isActive && "bg-primary", className)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}