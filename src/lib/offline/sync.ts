import { ApiError, apiFetch } from "@/lib/api/client";
import type { OfflineQueueItem } from "./db";
import {
  getSyncableQueueItems,
  markQueueItemCompleted,
  markQueueItemFailed,
  markQueueItemSyncing,
} from "./queue";

export type OfflineActionType = "SUBMIT_TP" | "SEND_MESSAGE" | (string & {});

export interface SyncMutationInput {
  clientMutationId: string;
  actionType: OfflineActionType;
  payload: Record<string, unknown>;
}

export interface SyncMutationResultItem {
  clientMutationId: string;
  status: "SUCCESS" | "ALREADY_PROCESSED" | "FAILED";
  error?: string;
}

export interface SyncBatchResponse {
  success?: boolean;
  results?: SyncMutationResultItem[];
}

export interface SyncQueueResult {
  processed: number;
  succeeded: number;
  failed: number;
  skippedOffline: boolean;
}

let activeSyncPromise: Promise<SyncQueueResult> | null = null;

// ---------- Helpers ----------

function isNetworkOrServerRetryableError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 408 || err.status === 429 || err.status >= 500;
  }
  return true;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return `HTTP ${err.status}: ${err.message}`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Erreur inconnue lors de la synchronisation";
}

function normalizePayload(payload: unknown): Record<string, unknown> {
  if (typeof payload === "object" && payload !== null && !Array.isArray(payload)) {
    return payload as Record<string, unknown>;
  }
  return payload !== undefined ? { data: payload } : {};
}

function resolveActionType(item: OfflineQueueItem): string | null {
  const raw = item as OfflineQueueItem & { actionType?: unknown };
  if (typeof raw.actionType === "string" && raw.actionType.trim().length > 0) {
    return raw.actionType.trim();
  }

  const normalizedPayload = normalizePayload(item.payload);
  if (
    typeof normalizedPayload.actionType === "string" &&
    normalizedPayload.actionType.trim().length > 0
  ) {
    return normalizedPayload.actionType.trim();
  }

  // Deduction legere a partir de l'endpoint si actionType n'a pas ete passe
  if (item.endpoint.includes("/tps/") && item.endpoint.endsWith("/submit")) {
    return "SUBMIT_TP";
  }
  if (item.endpoint.includes("/messages")) {
    return "SEND_MESSAGE";
  }

  return null;
}

// ---------- Sync groupee (/api/student/sync) ----------

async function syncBatchItems(
  batchItems: Array<{ item: OfflineQueueItem; actionType: string }>,
): Promise<{ succeeded: number; failed: number }> {
  let succeeded = 0;
  let failed = 0;

  for (const { item } of batchItems) {
    if (item.id !== undefined) {
      await markQueueItemSyncing(item.id);
    }
  }

  const mutations: SyncMutationInput[] = batchItems.map(({ item, actionType }) => {
    const rawPayload = normalizePayload(item.payload);
    const { actionType: _ignored, ...cleanPayload } = rawPayload;

    return {
      clientMutationId: item.clientRequestId,
      actionType,
      payload: cleanPayload,
    };
  });

  try {
    const response = await apiFetch<SyncBatchResponse>("/api/student/sync", {
      method: "POST",
      body: { mutations },
    });

    const resultsById = new Map<string, SyncMutationResultItem>();
    if (Array.isArray(response?.results)) {
      for (const resItem of response.results) {
        if (resItem?.clientMutationId) {
          resultsById.set(resItem.clientMutationId, resItem);
        }
      }
    }

    for (const { item } of batchItems) {
      if (item.id === undefined) continue;

      const serverResult = resultsById.get(item.clientRequestId);

      if (!serverResult) {
        // Si le serveur renvoie 200 sans detail par item, on considere le lot traite
        await markQueueItemCompleted(item.id);
        succeeded += 1;
        continue;
      }

      if (
        serverResult.status === "SUCCESS" ||
        serverResult.status === "ALREADY_PROCESSED"
      ) {
        await markQueueItemCompleted(item.id);
        succeeded += 1;
      } else {
        await markQueueItemFailed(
          item.id,
          serverResult.error ?? "Mutation rejetee par le serveur",
        );
        failed += 1;
      }
    }
  } catch (err) {
    const message = getErrorMessage(err);
    for (const { item } of batchItems) {
      if (item.id !== undefined) {
        await markQueueItemFailed(item.id, message);
      }
    }
    failed += batchItems.length;

    if (isNetworkOrServerRetryableError(err)) {
      throw err;
    }
  }

  return { succeeded, failed };
}

// ---------- Fallback individuel (si actionType absent et endpoint present) ----------

async function syncSingleFallbackItem(item: OfflineQueueItem): Promise<boolean> {
  if (item.id === undefined) return false;

  await markQueueItemSyncing(item.id);

  try {
    const basePayload = normalizePayload(item.payload);
    await apiFetch(item.endpoint, {
      method: item.method,
      body: {
        ...basePayload,
        clientMutationId: item.clientRequestId,
      },
    });
    await markQueueItemCompleted(item.id);
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      await markQueueItemCompleted(item.id);
      return true;
    }

    await markQueueItemFailed(item.id, getErrorMessage(err));
    if (isNetworkOrServerRetryableError(err)) {
      throw err;
    }
    return false;
  }
}

// ---------- Sync de toute la queue ----------

export async function syncOfflineQueue(
  maxRetries = 5,
): Promise<SyncQueueResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      processed: 0,
      succeeded: 0,
      failed: 0,
      skippedOffline: true,
    };
  }

  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async (): Promise<SyncQueueResult> => {
    const items = await getSyncableQueueItems(maxRetries);
    let processed = 0;
    let succeeded = 0;
    let failed = 0;

    const batch: Array<{ item: OfflineQueueItem; actionType: string }> = [];
    const fallbacks: OfflineQueueItem[] = [];

    for (const item of items) {
      const actionType = resolveActionType(item);
      if (actionType) {
        batch.push({ item, actionType });
      } else {
        fallbacks.push(item);
      }
    }

    if (batch.length > 0) {
      if (typeof navigator === "undefined" || navigator.onLine) {
        processed += batch.length;
        try {
          const res = await syncBatchItems(batch);
          succeeded += res.succeeded;
          failed += res.failed;
        } catch {
          failed += batch.length;
          return {
            processed,
            succeeded,
            failed,
            skippedOffline: false,
          };
        }
      }
    }

    for (const item of fallbacks) {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        break;
      }
      processed += 1;
      try {
        const ok = await syncSingleFallbackItem(item);
        if (ok) {
          succeeded += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
        break;
      }
    }

    return {
      processed,
      succeeded,
      failed,
      skippedOffline: false,
    };
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}

// ---------- Listener online ----------

export function registerOfflineSyncListener(
  onSyncComplete?: (result: SyncQueueResult) => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleOnline = () => {
    void syncOfflineQueue().then((result) => {
      if (onSyncComplete) {
        onSyncComplete(result);
      }
    });
  };

  window.addEventListener("online", handleOnline);

  return () => {
    window.removeEventListener("online", handleOnline);
  };
}