"use client";

import React, { useState } from "react";
import { CheckCircle2, Globe, Monitor, Moon, Sun, Trash2, Wifi } from "lucide-react";
import { dictionaries } from "@/lib/i18n";
import { useVaultStore } from "@/store/useVaultStore";

export default function SettingsPage() {
  const theme = useVaultStore((s) => s.theme);
  const setTheme = useVaultStore((s) => s.setTheme);
  const language = useVaultStore((s) => s.language);
  const setLanguage = useVaultStore((s) => s.setLanguage);
  const clearAllData = useVaultStore((s) => s.clearAllData);
  const favorites = useVaultStore((s) => s.favorites);
  const recentFiles = useVaultStore((s) => s.recentFiles);

  const [cleared, setCleared] = useState(false);
  const dict = dictionaries[language];

  const handleClear = async () => {
    await clearAllData();
    setCleared(true);
    setTimeout(() => setCleared(false), 3000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{dict.settings.title}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          {dict.settings.subtitle}
        </p>
      </div>

      {/* Theme */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold">{dict.settings.appearance}</h2>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {[
            { id: "system", label: dict.settings.themeSystem, icon: Monitor },
            { id: "light", label: dict.settings.themeLight, icon: Sun },
            { id: "dark", label: dict.settings.themeDark, icon: Moon },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id as "system" | "light" | "dark")}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-semibold transition ${
                  theme === opt.id
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "border-slate-200 dark:border-zinc-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Globe className="h-4 w-4 text-indigo-500" />
          {dict.settings.language}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[
            { id: "en", label: "English (US)" },
            { id: "hi", label: "हिन्दी (Hindi)" },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => setLanguage(l.id as "en" | "hi")}
              className={`rounded-xl border py-3 text-xs font-semibold transition ${
                language === l.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                  : "border-slate-200 dark:border-zinc-800"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Local Storage */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">{dict.settings.storage}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              {dict.settings.clearDataDesc} ({favorites.length} favorites, {recentFiles.length} cached files)
            </p>
          </div>
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {dict.settings.clearData}
          </button>
        </div>
        {cleared && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            {dict.settings.cleared}
          </p>
        )}
      </div>

      {/* PWA Status */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5">
          <Wifi className="h-4 w-4 text-emerald-500" />
          <span className="font-semibold">{dict.settings.offlineStatus}</span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
          Service Worker & Manifest Active
        </span>
      </div>
    </div>
  );
}
