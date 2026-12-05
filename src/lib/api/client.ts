/**
 * Client API centralise.
 * - Cote client : chemins relatifs (/api/...) avec credentials: "include" (cookies HttpOnly).
 * - Cote serveur (RSC) : forward manuel des cookies via next/headers vers NEXT_PUBLIC_API_URL.
 * - Gestion automatique du 401 cote client : refresh /api/auth/refresh une fois puis rejeu.
 */

// ---------- Types d'erreurs ----------

function extractErrorMessage(status: number, payload: unknown): string {
  if (payload && typeof payload === "object") {
    const obj = payload as { error?: unknown; message?: unknown };
    if (typeof obj.error === "string" && obj.error.trim()) {
      return obj.error.trim();
    }
    if (typeof obj.message === "string" && obj.message.trim()) {
      return obj.message.trim();
    }
  }
  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }
  return `Erreur API (${status})`;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public payload: unknown,
    message?: string,
  ) {
    super(message ?? extractErrorMessage(status, payload));
    this.name = "ApiError";
  }
}

export class ConflictError extends ApiError {
  constructor(payload: unknown) {
    super(409, payload, extractErrorMessage(409, payload));
    this.name = "ConflictError";
  }
}

export class RateLimitError extends ApiError {
  constructor(
    payload: unknown,
    public retryAfterSeconds?: number,
  ) {
    super(429, payload, extractErrorMessage(429, payload));
    this.name = "RateLimitError";
  }
}

export class UnauthorizedError extends ApiError {
  constructor(payload: unknown) {
    super(401, payload, extractErrorMessage(401, payload));
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends ApiError {
  constructor(payload: unknown) {
    super(403, payload, extractErrorMessage(403, payload));
    this.name = "ForbiddenError";
  }
}

// ---------- Options ----------

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Si true, ne tente pas le refresh automatique sur 401. */
  skipAuthRefresh?: boolean;
  /** Si true, ne redirige pas automatiquement vers /login sur 401 cote client. */
  skipUnauthorizedRedirect?: boolean;
}

// ---------- Etat interne ----------

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function attemptRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "include",
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function redirectToLoginIfNeeded(skipRedirect?: boolean): void {
  if (skipRedirect || typeof window === "undefined") return;
  const currentPath = window.location.pathname;
  if (!currentPath.startsWith("/login")) {
    window.location.assign("/login");
  }
}

// ---------- Resolution URL & Cookies (Client vs RSC) ----------

async function resolveRequestTarget(path: string): Promise<{
  url: string;
  cookieHeader?: string;
  isServer: boolean;
}> {
  const apiPath = path.startsWith("/api") ? path : `/api${path}`;
  const isServer = typeof window === "undefined";

  if (!isServer) {
    return { url: apiPath, isServer: false };
  }

  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
  const url = baseUrl ? `${baseUrl}${apiPath}` : apiPath;

  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    return { url, cookieHeader, isServer: true };
  } catch {
    return { url, isServer: true };
  }
}

// ---------- Helpers requete & reponse ----------

function buildRequestInit(
  options: ApiFetchOptions,
  target: { isServer: boolean; cookieHeader?: string },
): RequestInit {
  const {
    body,
    skipAuthRefresh: _skipRefresh,
    skipUnauthorizedRedirect: _skipRedirect,
    headers,
    ...rest
  } = options;

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;
  const isString = typeof body === "string";

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (isFormData || isString) {
      serializedBody = body as BodyInit;
    } else {
      serializedBody = JSON.stringify(body);
    }
  }

  const mergedHeaders = new Headers(headers);
  if (
    serializedBody !== undefined &&
    !isFormData &&
    !mergedHeaders.has("Content-Type")
  ) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  if (target.isServer && target.cookieHeader && !mergedHeaders.has("Cookie")) {
    mergedHeaders.set("Cookie", target.cookieHeader);
  }

  return {
    ...rest,
    cache: rest.cache ?? (target.isServer ? "no-store" : "default"),
    credentials: target.isServer ? undefined : "include",
    headers: mergedHeaders,
    body: serializedBody,
  };
}

async function parsePayload(res: Response): Promise<unknown> {
  if (res.status === 204 || res.status === 205) {
    return null;
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return await res.json();
    } catch {
      return null;
    }
  }

  return await res.text().catch(() => null);
}

function throwForStatus(
  status: number,
  payload: unknown,
  res: Response,
  skipUnauthorizedRedirect?: boolean,
): never {
  switch (status) {
    case 401:
      redirectToLoginIfNeeded(skipUnauthorizedRedirect);
      throw new UnauthorizedError(payload);
    case 403:
      throw new ForbiddenError(payload);
    case 409:
      throw new ConflictError(payload);
    case 429: {
      const retryAfter = res.headers.get("retry-after");
      const seconds = retryAfter ? Number.parseInt(retryAfter, 10) : undefined;
      throw new RateLimitError(
        payload,
        Number.isNaN(seconds) ? undefined : seconds,
      );
    }
    default:
      throw new ApiError(status, payload);
  }
}

// ---------- Fetch principal ----------

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const target = await resolveRequestTarget(path);
  const init = buildRequestInit(options, target);

  let res = await fetch(target.url, init);

  // 401 : tenter un refresh une seule fois cote client
  if (res.status === 401 && !options.skipAuthRefresh && !target.isServer) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      res = await fetch(target.url, init);
    }
  }

  if (!res.ok) {
    const payload = await parsePayload(res);
    throwForStatus(
      res.status,
      payload,
      res,
      options.skipUnauthorizedRedirect,
    );
  }

  if (res.status === 204 || res.status === 205) {
    return undefined as T;
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return (await res.json()) as T;
    } catch {
      return undefined as T;
    }
  }

  return (await res.text()) as unknown as T;
}

// ---------- Helper pour telechargement de blob (PDF) ----------

export async function apiFetchBlob(
  path: string,
  options: ApiFetchOptions = {},
): Promise<Blob> {
  const target = await resolveRequestTarget(path);
  const init = buildRequestInit(options, target);

  let res = await fetch(target.url, init);

  if (res.status === 401 && !options.skipAuthRefresh && !target.isServer) {
    const refreshed = await attemptRefresh();
    if (refreshed) {
      res = await fetch(target.url, init);
    }
  }

  if (!res.ok) {
    const payload = await parsePayload(res);
    throwForStatus(
      res.status,
      payload,
      res,
      options.skipUnauthorizedRedirect,
    );
  }

  return await res.blob();
}