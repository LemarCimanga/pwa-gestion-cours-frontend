"use client";

import { useEffect, useState } from "react";

/**
 * Hook qui detecte l'etat de la connexion reseau.
 * - Retourne `true` si `navigator.onLine` est true.
 * - Ecoute les evenements `online` et `offline`.
 * - Retourne `true` par defaut au SSR (pour eviter un flash "hors ligne").
 *
 * Usage :
 *   const isOnline = useOnlineStatus();
 *   if (!isOnline) <OfflineBanner />;
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Initialise avec l'etat reel (cote client uniquement)
    if (typeof navigator !== "undefined") {
      setIsOnline(navigator.onLine);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}