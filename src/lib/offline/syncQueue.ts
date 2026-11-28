import { ApiError, apiFetch } from "@/lib/api/client";

export type OfflineMutationType =
  | "ATTENDANCE_MARK"
  | "GRADE_DRAFT"
  | "PUSH_SUBSCRIBE"
  | "PUSH_UNSUBSCRIBE";

export interface QueuedMutation {
  clientMutationId: string;
  type: OfflineMutationType;
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
}

const STORAGE_KEY = "pwa_gestion_cours_offline_queue_v1";

function createMutationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mut_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readQueue(): QueuedMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedMutation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPendingMutations(): QueuedMutation[] {
  return readQueue();
}

export function getPendingMutationsCount(): number {
  return readQueue().length;
}

export function enqueueMutation(
  type: OfflineMutationType,
  payload: Record<string, unknown>,
): QueuedMutation {
  const mutation: QueuedMutation = {
    clientMutationId: createMutationId(),
    type,
    payload,
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  const current = readQueue();
  writeQueue([...current, mutation]);
  return mutation;
}

export function clearSyncedMutations(syncedIds: string[]): void {
  if (syncedIds.length === 0) return;
  const syncedSet = new Set(syncedIds);
  const remaining = readQueue().filter(
    (item) => !syncedSet.has(item.clientMutationId),
  );
  writeQueue(remaining);
}

export interface FlushSyncResult {
  syncedIds: string[];
  failedCount: number;
  remainingCount: number;
}

export async function flushOfflineQueue(): Promise<FlushSyncResult> {
  const queue = readQueue();
  if (queue.length === 0) {
    return { syncedIds: [], failedCount: 0, remainingCount: 0 };
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      syncedIds: [],
      failedCount: queue.length,
      remainingCount: queue.length,
    };
  }

  try {
    await apiFetch<unknown>("/student/sync", {
      method: "POST",
      body: {
        mutations: queue.map((m) => ({
          clientMutationId: m.clientMutationId,
          type: m.type,
          payload: m.payload,
          createdAt: m.createdAt,
        })),
      },
    });

    const syncedIds = queue.map((m) => m.clientMutationId);
    writeQueue([]);
    return {
      syncedIds,
      failedCount: 0,
      remainingCount: 0,
    };
  } catch (err) {
    // Si le serveur rejette définitivement (400/401/403), ne pas boucler infiniment
    if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429) {
      return {
        syncedIds: [],
        failedCount: queue.length,
        remainingCount: queue.length,
      };
    }

    const incremented = queue.map((item) => ({
      ...item,
      retries: item.retries + 1,
    }));
    writeQueue(incremented);

    return {
      syncedIds: [],
      failedCount: incremented.length,
      remainingCount: incremented.length,
    };
  }
}