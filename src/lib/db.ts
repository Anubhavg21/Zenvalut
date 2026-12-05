import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface RecentFileRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified: number;
  addedAt: number;
  lastToolSlug?: string;
  previewDataUrl?: string;
  blob?: Blob;
}

export interface VaultSettings {
  theme: "system" | "light" | "dark";
  language: "en" | "hi";
  sidebarCollapsed: boolean;
  reduceMotion: boolean;
}

interface ZenvaultDB extends DBSchema {
  favorites: {
    key: string;
    value: {
      slug: string;
      addedAt: number;
    };
  };
  recentFiles: {
    key: string;
    value: RecentFileRecord;
    indexes: { "by-addedAt": number };
  };
  settings: {
    key: string;
    value: {
      key: string;
      value: unknown;
    };
  };
}

const DB_NAME = "zenvault-local-vault";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ZenvaultDB>> | null = null;

function getDB() {
  if (typeof window === "undefined") return null;
  if (!dbPromise) {
    dbPromise = openDB<ZenvaultDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("favorites")) {
          db.createObjectStore("favorites", { keyPath: "slug" });
        }
        if (!db.objectStoreNames.contains("recentFiles")) {
          const store = db.createObjectStore("recentFiles", { keyPath: "id" });
          store.createIndex("by-addedAt", "addedAt");
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

export async function getFavorites(): Promise<string[]> {
  const db = getDB();
  if (!db) return [];
  const all = await (await db).getAll("favorites");
  return all.sort((a, b) => a.addedAt - b.addedAt).map((item) => item.slug);
}

export async function setFavorite(slug: string, active: boolean): Promise<void> {
  const db = getDB();
  if (!db) return;
  const conn = await db;
  if (active) {
    await conn.put("favorites", { slug, addedAt: Date.now() });
  } else {
    await conn.delete("favorites", slug);
  }
}

export async function getRecentFiles(limit = 16): Promise<RecentFileRecord[]> {
  const db = getDB();
  if (!db) return [];
  const conn = await db;
  const all = await conn.getAllFromIndex("recentFiles", "by-addedAt");
  return all.reverse().slice(0, limit);
}

export async function saveRecentFile(file: RecentFileRecord): Promise<void> {
  const db = getDB();
  if (!db) return;
  const conn = await db;
  // Avoid storing huge blobs (>25 MB) permanently in IDB to preserve browser quota
  const safeRecord: RecentFileRecord = {
    ...file,
    blob: file.size <= 25 * 1024 * 1024 ? file.blob : undefined,
  };
  await conn.put("recentFiles", safeRecord);

  // Trim older records beyond 20
  const all = await conn.getAllFromIndex("recentFiles", "by-addedAt");
  if (all.length > 20) {
    const toDelete = all.slice(0, all.length - 20);
    await Promise.all(toDelete.map((item) => conn.delete("recentFiles", item.id)));
  }
}

export async function clearRecentFiles(): Promise<void> {
  const db = getDB();
  if (!db) return;
  await (await db).clear("recentFiles");
}

export async function getVaultSettings(): Promise<Partial<VaultSettings>> {
  const db = getDB();
  if (!db) return {};
  const conn = await db;
  const rows = await conn.getAll("settings");
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result as Partial<VaultSettings>;
}

export async function saveVaultSetting<K extends keyof VaultSettings>(
  key: K,
  value: VaultSettings[K]
): Promise<void> {
  const db = getDB();
  if (!db) return;
  await (await db).put("settings", { key, value });
}

export async function clearAllVaultData(): Promise<void> {
  const db = getDB();
  if (!db) return;
  const conn = await db;
  await Promise.all([
    conn.clear("favorites"),
    conn.clear("recentFiles"),
    conn.clear("settings"),
  ]);
}
