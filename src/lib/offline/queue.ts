import {
  offlineDb,
  type OfflineCacheEntry,
  type OfflineMutationMethod,
  type OfflineQueueItem,
} from "./db";

export type QueuedActionType = "SUBMIT_TP" | "SEND_MESSAGE" | (string & {});

export interface EnqueueMutationInput {
  /** Type d'action metier pour /api/student/sync (ex: "SUBMIT_TP", "SEND_MESSAGE"). */
  actionType?: QueuedActionType;
  /** Route cible (optionnelle si actionType est fourni, sinon par defaut "/api/student/sync"). */
  endpoint?: string;
  method?: OfflineMutationMethod;
  payload?: unknown;
  clientRequestId?: string;
}

export type QueueItemWithAction = OfflineQueueItem & {
  actionType?: QueuedActionType;
};

function generateClientRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeEndpoint(endpoint?: string): string {
  if (!endpoint || endpoint.trim().length === 0) {
    return "/api/student/sync";
  }
  if (endpoint.startsWith("/api")) {
    return endpoint;
  }
  return `/api${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
}

/**
 * Ajoute une mutation dans la file offline.
 * Si un clientRequestId existe deja, retourne l'entree existante.
 */
export async function enqueueMutation(
  input: EnqueueMutationInput,
): Promise<QueueItemWithAction> {
  const now = Date.now();
  const clientRequestId =
    input.clientRequestId ?? generateClientRequestId();

  const existing = await offlineDb.queue
    .where("clientRequestId")
    .equals(clientRequestId)
    .first();

  if (existing) {
    return existing as QueueItemWithAction;
  }

  const normalizedPayload =
    typeof input.payload === "object" &&
    input.payload !== null &&
    !Array.isArray(input.payload)
      ? {
          ...(input.payload as Record<string, unknown>),
          ...(input.actionType ? { actionType: input.actionType } : {}),
        }
      : input.payload;

  const item: QueueItemWithAction = {
    clientRequestId,
    endpoint: normalizeEndpoint(input.endpoint),
    method: input.method ?? "POST",
    actionType: input.actionType,
    payload: normalizedPayload,
    status: "pending",
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  const id = await offlineDb.queue.add(item as OfflineQueueItem);
  return { ...item, id };
}

/**
 * Recupere les elements prets a etre synchronises,
 * en remettant en "pending" d'eventuels elements restes en "syncing".
 */
export async function getSyncableQueueItems(
  maxRetries = 5,
): Promise<QueueItemWithAction[]> {
  const now = Date.now();

  await offlineDb.queue
    .where("status")
    .equals("syncing")
    .modify({ status: "pending", updatedAt: now });

  const items = await offlineDb.queue.orderBy("createdAt").toArray();
  return items.filter(
    (item) =>
      item.status === "pending" ||
      (item.status === "failed" && item.retryCount < maxRetries),
  ) as QueueItemWithAction[];
}

export async function markQueueItemSyncing(id: number): Promise<void> {
  await offlineDb.queue.update(id, {
    status: "syncing",
    updatedAt: Date.now(),
  });
}

export async function markQueueItemCompleted(id: number): Promise<void> {
  await offlineDb.queue.delete(id);
}

export async function markQueueItemFailed(
  id: number,
  errorMessage: string,
): Promise<void> {
  const current = await offlineDb.queue.get(id);
  if (!current) return;

  await offlineDb.queue.update(id, {
    status: "failed",
    retryCount: current.retryCount + 1,
    lastError: errorMessage,
    updatedAt: Date.now(),
  });
}

export async function resetFailedQueueItems(): Promise<number> {
  const now = Date.now();
  return offlineDb.queue
    .where("status")
    .equals("failed")
    .modify({
      status: "pending",
      retryCount: 0,
      lastError: undefined,
      updatedAt: now,
    });
}

// ---------- Helpers cache local ----------

export async function setCachedData<T>(key: string, data: T): Promise<void> {
  const entry: OfflineCacheEntry<T> = {
    key,
    data,
    updatedAt: Date.now(),
  };
  await offlineDb.cache.put(entry);
}

export async function getCachedData<T>(
  key: string,
  maxAgeMs?: number,
): Promise<T | null> {
  const entry = await offlineDb.cache.get(key);
  if (!entry) return null;

  if (maxAgeMs !== undefined && Date.now() - entry.updatedAt > maxAgeMs) {
    return null;
  }

  return entry.data as T;
}