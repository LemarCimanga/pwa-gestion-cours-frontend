"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

import { apiFetch, UnauthorizedError } from "@/lib/api/client";
import type { Role } from "@/lib/constants";

// ---------- Contrat /api/auth/me ----------

const meResponseSchema = z.object({
  authenticated: z.boolean(),
  role: z.enum(["STUDENT", "PROF", "STAFF"]).optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  mustChangePassword: z.boolean().optional().default(false),
});

export interface Session {
  role: Role;
  name: string;
  email: string;
  mustChangePassword: boolean;
}

interface UseSessionResult {
  session: Session | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Recupere la session courante via GET /api/auth/me.
 * - Si 200 { authenticated: true } -> session remplie.
 * - Si 200 { authenticated: false } ou 401 -> session = null (non connecte).
 * - Autre erreur -> error rempli, session = null.
 */
export function useSession(): UseSessionResult {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchSession = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const raw = await apiFetch<unknown>("/auth/me");
      const data = meResponseSchema.parse(raw);

      if (
        data.authenticated &&
        data.role &&
        data.name &&
        data.email
      ) {
        setSession({
          role: data.role,
          name: data.name,
          email: data.email,
          mustChangePassword: data.mustChangePassword,
        });
      } else {
        setSession(null);
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setSession(null);
      } else {
        setError(err instanceof Error ? err : new Error(String(err)));
        setSession(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return { session, loading, error, refetch: fetchSession };
}