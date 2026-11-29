import { NextResponse, type NextRequest } from "next/server";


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

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons") ||
    pathname.startsWith("/logo") ||
    pathname === "/favicon.ico" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js" ||
    pathname.startsWith("/swe-worker-") ||
    pathname.startsWith("/workbox-")
  ) {
    return NextResponse.next();
  }

  const hasSession =
    request.cookies.has("access_token") ||
    request.cookies.has("refresh_token");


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
   
    "/((?!_next/static|_next/image|favicon.ico|icons|logo|manifest\\.webmanifest|manifest\\.json|sw\\.js|swe-worker-.*\\.js|workbox-.*\\.js|api).*)",
  ],
};