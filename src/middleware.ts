import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware de garde des routes.
 *
 * Regles :
 * - Routes publiques (login, register, forgot-password, reset-password) :
 *   accessibles sans session. Si un cookie de session est deja present
 *   et que l'utilisateur va sur /login, on le laisse faire (le backend
 *   validera, et le formulaire redirigera vers le dashboard).
 * - Routes etudiant ((student)) : requierent un cookie de session.
 * - Routes admin ((admin)) : requierent un cookie de session.
 * - /change-password : requierent un cookie de session.
 *
 * On ne fait PAS de verification cryptographique ici (le middleware Edge
 * ne peut pas utiliser jsonwebtoken avec les cles serveur). On verifie
 * seulement la presence des cookies, et le backend fera la vraie
 * validation a chaque appel API (retour 401 -> redirect /login par le client).
 */

const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Routes API : laisse passer (le backend gere l'auth)
  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // Fichiers statiques Next.js
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.webmanifest"
  ) {
    return NextResponse.next();
  }

  const hasSession =
    request.cookies.has("access_token") ||
    request.cookies.has("refresh_token");

  // Route publique : si deja connecte et va sur /login, on peut le
  // rediriger vers le dashboard. Pour l'instant, on le laisse.
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Route protegee sans session -> /login
  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Applique le middleware a toutes les routes sauf :
     * - _next/static, _next/image (assets)
     * - favicon.ico, manifest, icons (statique)
     * - api (le backend gere)
     */
    "/((?!_next/static|_next/image|favicon.ico|icons|manifest.webmanifest|api).*)",
  ],
};