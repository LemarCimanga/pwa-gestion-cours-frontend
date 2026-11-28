import Dexie, { type EntityTable } from "dexie";

export type OfflineMutationMethod = "POST" | "PUT" | "PATCH" | "DELETE";

export type OfflineQueueStatus = "pending" | "syncing" | "failed";

export interface OfflineQueueItem {
  id?: number;
  /** Identifiant unique d'idempotence pour eviter les doublons cote serveur. */
  clientRequestId: string;
  /** Chemin relatif (/api/... ou /...). */
  endpoint: string;
  method: OfflineMutationMethod;
  payload?: unknown;
  status: OfflineQueueStatus;
  retryCount: number;
  lastError?: string;
  createdAt: number;
  updatedAt: number;
}

export interface OfflineCacheEntry<T = unknown> {
  key: string;
  data: T;
  updatedAt: number;
}

class CetOfflineDatabase extends Dexie {
  public queue!: EntityTable<OfflineQueueItem, "id">;
  public cache!: EntityTable<OfflineCacheEntry, "key">;

  constructor() {
    super("cet_rdc_offline_db");

    this.version(1).stores({
      queue: "++id, &clientRequestId, status, createdAt, updatedAt",
      cache: "key, updatedAt",
    });
  }

  /**
   * Compte les mutations en attente de synchronisation.
   */
  async countPending(): Promise<number> {
    return this.queue.where("status").equals("pending").count();
  }

  /**
   * Compte toutes les mutations (pending + syncing + failed).
   */
  async countAll(): Promise<number> {
    return this.queue.count();
  }

  /**
   * Vide la queue (utile apres un logout ou en cas de corruption).
   */
  async clearQueue(): Promise<void> {
    await this.queue.clear();
  }

  /**
   * Vide le cache (utile apres un logout).
   */
  async clearCache(): Promise<void> {
    await this.cache.clear();
  }
}

export const offlineDb = new CetOfflineDatabase();