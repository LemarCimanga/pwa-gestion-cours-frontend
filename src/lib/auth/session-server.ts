import { cookies } from "next/headers";
import { z } from "zod";

import type { Role } from "@/lib/constants";

const meResponseSchema = z.object({
  authenticated: z.boolean(),
  role: z.enum(["STUDENT", "PROF", "STAFF"]).optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  mustChangePassword: z.boolean().optional().default(false),
});

export interface ServerSession {
  role: Role;
  name: string;
  email: string;
  mustChangePassword: boolean;
}

/**
 * Recupere la session cote serveur (RSC / Layout / Page).
 * Utilise fetch avec cookies forwarded manuellement, car on n'a pas
 * d'acces direct a l'API depuis le serveur (rewrite Next.js ne fonctionne
 * que cote client en dev).
 */
export async function useSessionServer(): Promise<ServerSession | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token");
  const refreshToken = cookieStore.get("refresh_token");

  if (!accessToken && !refreshToken) {
    return null;
  }

  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
  if (!apiUrl) {
    return null;
  }

  try {
    const res = await fetch(`${apiUrl}/api/auth/me`, {
      method: "GET",
      headers: {
        Cookie: cookieHeader,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const raw = await res.json();
    const data = meResponseSchema.parse(raw);

    if (
      data.authenticated &&
      data.role &&
      data.name &&
      data.email
    ) {
      return {
        role: data.role,
        name: data.name,
        email: data.email,
        mustChangePassword: data.mustChangePassword,
      };
    }
    return null;
  } catch {
    return null;
  }
}