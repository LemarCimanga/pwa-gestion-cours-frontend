import { defaultCache } from "@serwist/next/worker";
import {
  type PrecacheEntry,
  type SerwistGlobalConfig,
  Serwist,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const isExcludedRoute = (pathname: string): boolean => {
  const excludedPrefixes = [
    "/admin",
    "/student",
    "/api",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ];

  return excludedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
};

const isNextInternalRequest = (request: Request): boolean => {
  return (
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-Prefetch") === "1" ||
    request.headers.has("Next-Router-State-Tree")
  );
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST ?? [],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,

  runtimeCaching: [
    {
      matcher({ request, url }) {
        if (request.method !== "GET") {
          return true;
        }
        return (
          isExcludedRoute(url.pathname) || isNextInternalRequest(request)
        );
      },

      handler: async ({ request }) => {
        try {
          return await fetch(request);
        } catch {
          if (request.mode === "navigate") {
            const cachedOffline = await caches.match("/offline");
            if (cachedOffline) {
              return cachedOffline;
            }
          }

          return new Response(
            JSON.stringify({ message: "Service indisponible" }),
            {
              status: 503,
              statusText: "Service Unavailable",
              headers: { "Content-Type": "application/json; charset=utf-8" },
            },
          );
        }
      },
    },

    ...defaultCache,
  ],

  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          const { pathname } = new URL(request.url);
          return request.destination === "document" && !isExcludedRoute(pathname);
        },
      },
    ],
  },
});

serwist.addEventListeners();