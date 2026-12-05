"use client";

import { create } from "zustand";
import {
  clearAllVaultData,
  clearRecentFiles,
  getFavorites,
  getRecentFiles,
  getVaultSettings,
  saveRecentFile,
  saveVaultSetting,
  setFavorite,
  type RecentFileRecord,
  type VaultSettings,
} from "@/lib/db";
import type { ToolCategoryId } from "@/lib/tools";
import { generateImageThumbnail } from "@/lib/utils";

interface VaultState {
  hydrated: boolean;
  favorites: string[];
  recentFiles: RecentFileRecord[];
  stagedFiles: File[];
  theme: VaultSettings["theme"];
  language: VaultSettings["language"];
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  activeCategory: ToolCategoryId | "all";
  supportOpen: boolean;

  hydrate: () => Promise<void>;
  toggleFavorite: (slug: string) => Promise<void>;
  recordFiles: (files: File[], toolSlug?: string) => Promise<void>;
  clearRecent: () => Promise<void>;
  setStagedFiles: (files: File[]) => void;
  clearStagedFiles: () => void;
  setTheme: (theme: VaultSettings["theme"]) => Promise<void>;
  setLanguage: (lang: VaultSettings["language"]) => Promise<void>;
  setSidebarCollapsed: (collapsed: boolean) => Promise<void>;
  setCommandOpen: (open: boolean) => void;
  setActiveCategory: (category: ToolCategoryId | "all") => void;
  setSupportOpen: (open: boolean) => void;
  clearAllData: () => Promise<void>;
}

export const useVaultStore = create<VaultState>((set, get) => ({
  hydrated: false,
  favorites: ["pdf-merge", "image-compress", "json-studio", "qr-generator"],
  recentFiles: [],
  stagedFiles: [],
  theme: "system",
  language: "en",
  sidebarCollapsed: false,
  commandOpen: false,
  activeCategory: "all",
  supportOpen: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const [favs, recent, settings] = await Promise.all([
        getFavorites(),
        getRecentFiles(16),
        getVaultSettings(),
      ]);
      set({
        hydrated: true,
        favorites: favs.length > 0 ? favs : get().favorites,
        recentFiles: recent,
        theme: settings.theme ?? "system",
        language: settings.language ?? "en",
        sidebarCollapsed: settings.sidebarCollapsed ?? false,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  toggleFavorite: async (slug) => {
    const current = get().favorites;
    const exists = current.includes(slug);
    const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
    set({ favorites: next });
    await setFavorite(slug, !exists);
  },

  recordFiles: async (files, toolSlug) => {
    if (files.length === 0) return;
    const records: RecentFileRecord[] = await Promise.all(
      files.slice(0, 6).map(async (f) => ({
        id: `${f.name}-${f.size}-${f.lastModified}`,
        name: f.name,
        size: f.size,
        type: f.type || "application/octet-stream",
        lastModified: f.lastModified,
        addedAt: Date.now(),
        lastToolSlug: toolSlug,
        previewDataUrl: await generateImageThumbnail(f),
        blob: f,
      }))
    );

    for (const rec of records) {
      await saveRecentFile(rec);
    }

    const updated = await getRecentFiles(16);
    set({ recentFiles: updated });
  },

  clearRecent: async () => {
    await clearRecentFiles();
    set({ recentFiles: [] });
  },

  setStagedFiles: (files) => set({ stagedFiles: files }),
  clearStagedFiles: () => set({ stagedFiles: [] }),

  setTheme: async (theme) => {
    set({ theme });
    await saveVaultSetting("theme", theme);
  },

  setLanguage: async (language) => {
    set({ language });
    await saveVaultSetting("language", language);
  },

  setSidebarCollapsed: async (sidebarCollapsed) => {
    set({ sidebarCollapsed });
    await saveVaultSetting("sidebarCollapsed", sidebarCollapsed);
  },

  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  setSupportOpen: (supportOpen) => set({ supportOpen }),

  clearAllData: async () => {
    await clearAllVaultData();
    set({
      favorites: [],
      recentFiles: [],
      stagedFiles: [],
      theme: "system",
      language: "en",
      sidebarCollapsed: false,
    });
  },
}));
