import { ApiError, apiFetch } from "@/lib/api/client";
import { enqueueMutation, flushOfflineQueue } from "@/lib/offline/syncQueue";

export type PushPermissionStatus = NotificationPermission | "unsupported";

export interface PushSubscriptionPayload {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface SubscribePushOptions {
  /** Route backend d'enregistrement (defaut: "/student/push/subscribe"). */
  endpoint?: string;
  /** Cle publique VAPID (defaut: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY). */
  vapidPublicKey?: string;
}

export function isPushSupported(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function getPushPermissionStatus(): PushPermissionStatus {
  if (!isPushSupported()) {
    return "unsupported";
  }
  return Notification.permission;
}

/**
 * Convertit une cle VAPID base64url en Uint8Array pour PushManager.subscribe().
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

function serializeSubscription(
  subscription: PushSubscription,
): PushSubscriptionPayload {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh ?? "";
  const auth = json.keys?.auth ?? "";

  if (!json.endpoint || !p256dh || !auth) {
    throw new Error("Souscription Push incomplete (endpoint ou cles manquantes)");
  }

  return {
    endpoint: json.endpoint,
    p256dh,
    auth,
  };
}

/**
 * Recupere la souscription Push active du Service Worker courant, si elle existe.
 */
export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) {
    return null;
  }

  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

/**
 * Demande la permission, abonne l'utilisateur au service Push VAPID
 * et transmet la souscription au backend (/student/push/subscribe via apiFetch).
 */
export async function subscribeToPushNotifications(
  options: SubscribePushOptions = {},
): Promise<{
  permission: PushPermissionStatus;
  subscription: PushSubscriptionPayload | null;
  queuedOffline?: boolean;
}> {
  if (!isPushSupported()) {
    return {
      permission: "unsupported",
      subscription: null,
    };
  }

  const vapidPublicKey =
    options.vapidPublicKey ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  if (!vapidPublicKey || vapidPublicKey.trim().length === 0) {
    throw new Error(
      "Cle publique VAPID manquante (definir NEXT_PUBLIC_VAPID_PUBLIC_KEY)",
    );
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    return {
      permission,
      subscription: null,
    };
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey.trim());
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey as unknown as BufferSource,
    });
  }

  const payload = serializeSubscription(subscription);
  const subscribeUrl = options.endpoint ?? "/student/push/subscribe";

  try {
    await apiFetch(subscribeUrl, {
      method: "POST",
      body: payload,
    });

    return {
      permission,
      subscription: payload,
      queuedOffline: false,
    };
  } catch (err) {
    const isTransient =
      (typeof navigator !== "undefined" && !navigator.onLine) ||
      (err instanceof ApiError &&
        (err.status >= 500 || err.status === 408 || err.status === 429));

    if (isTransient) {
      enqueueMutation("PUSH_SUBSCRIBE", { ...payload });
      return {
        permission,
        subscription: payload,
        queuedOffline: true,
      };
    }

    throw err;
  }
}

/**
 * Desabonne l'utilisateur localement.
 */
export async function unsubscribeFromPushNotifications(): Promise<boolean> {
  if (!isPushSupported()) {
    return false;
  }

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    return false;
  }

  return subscription.unsubscribe();
}

/**
 * Enregistre le Service Worker et declenche la synchronisation hors-ligne au retour reseau.
 */
export async function registerServiceWorkerAndSync(
  swPath = "/sw.js",
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined") {
    return null;
  }

  window.addEventListener("online", () => {
    void flushOfflineQueue();
  });

  if (navigator.onLine) {
    void flushOfflineQueue();
  }

  if (!("serviceWorker" in navigator)) {
    return null;
  }

  try {
    return await navigator.serviceWorker.register(swPath, { scope: "/" });
  } catch {
    return null;
  }
}