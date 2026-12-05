"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CornerDownLeft,
  Globe,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  X,
} from "lucide-react";
import { fuzzySearchTools, TOOLS, type ToolDefinition } from "@/lib/tools";
import { useVaultStore } from "@/store/useVaultStore";
import { CategoryIcon } from "@/components/CategoryIcon";

type PaletteItem =
  | { kind: "tool"; tool: ToolDefinition }
  | {
      kind: "action";
      id: string;
      label: string;
      hint: string;
      run: () => void;
      icon: React.ReactNode;
    };

export function CommandPalette() {
  const router = useRouter();
  const open = useVaultStore((s) => s.commandOpen);
  const setOpen = useVaultStore((s) => s.setCommandOpen);
  const favorites = useVaultStore((s) => s.favorites);
  const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
  const theme = useVaultStore((s) => s.theme);
  const setTheme = useVaultStore((s) => s.setTheme);
  const language = useVaultStore((s) => s.language);
  const setLanguage = useVaultStore((s) => s.setLanguage);

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const items: PaletteItem[] = useMemo(() => {
    const matchedTools = query.trim()
      ? fuzzySearchTools(query).slice(0, 12)
      : [
          ...TOOLS.filter((t) => favorites.includes(t.slug)),
          ...TOOLS.filter((t) => !favorites.includes(t.slug) && t.featured),
        ].slice(0, 9);

    const result: PaletteItem[] = matchedTools.map((tool) => ({
      kind: "tool",
      tool,
    }));

    const q = query.trim().toLowerCase();
    const actions: PaletteItem[] = [
      {
        kind: "action",
        id: "theme-toggle",
        label: `Cycle Appearance (${theme})`,
        hint: "System / Light / Dark",
        icon: theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
        run: () => {
          const order: ("system" | "light" | "dark")[] = ["system", "light", "dark"];
          setTheme(order[(order.indexOf(theme) + 1) % order.length]);
        },
      },
      {
        kind: "action",
        id: "lang-toggle",
        label: `Switch Language (${language === "en" ? "English → हिन्दी" : "हिन्दी → English"})`,
        hint: "EN / HI",
        icon: <Globe className="h-4 w-4" />,
        run: () => setLanguage(language === "en" ? "hi" : "en"),
      },
      {
        kind: "action",
        id: "go-privacy",
        label: "Privacy Guarantee",
        hint: "Zero-upload architecture",
        icon: <ShieldCheck className="h-4 w-4" />,
        run: () => {
          setOpen(false);
          router.push("/privacy");
        },
      },
      {
        kind: "action",
        id: "go-settings",
        label: "Vault Settings",
        hint: "Preferences & local data",
        icon: <Settings className="h-4 w-4" />,
        run: () => {
          setOpen(false);
          router.push("/settings");
        },
      },
    ];

    const filteredActions = q
      ? actions.filter(
          (a) =>
            a.kind === "action" &&
            (a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q))
        )
      : actions;

    return [...result, ...filteredActions];
  }, [query, favorites, theme, language, setTheme, setLanguage, setOpen, router]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const executeItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    if (item.kind === "tool") {
      setOpen(false);
      router.push(`/tools/${item.tool.slug}`);
    } else {
      item.run();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      executeItem(items[selectedIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#0F1117]/45 px-4 pt-[13vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            role="dialog"
            aria-label="Zenvault Command Palette"
            className="w-full max-w-[600px] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_24px_64px_-12px_rgba(17,24,39,0.2)] dark:border-[#2E3340] dark:bg-[#1A1D27] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center gap-3 border-b border-[#E5E7EB] px-4 py-3.5 dark:border-[#2E3340]">
              <Search className="h-4 w-4 text-[#9CA3AF] dark:text-[#71717A]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools, formats, or commands..."
                className="flex-1 bg-transparent text-[14px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-[#F3F4F6] dark:placeholder:text-[#71717A]"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#22252F]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <kbd className="rounded-md border border-[#E5E7EB] bg-[#F8F9FB] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#6B7280] dark:border-[#2E3340] dark:bg-[#13151C] dark:text-[#A1A1AA]">
                ESC
              </kbd>
            </div>

            <div ref={listRef} className="max-h-[54vh] overflow-y-auto p-2">
              {items.length === 0 ? (
                <div className="py-12 text-center">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 text-[#9CA3AF] dark:text-[#71717A]" />
                  <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#A1A1AA]">
                    No tools matching &ldquo;{query}&rdquo;
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {items.map((item, idx) => {
                    const active = idx === selectedIndex;
                    if (item.kind === "tool") {
                      const isFav = favorites.includes(item.tool.slug);
                      return (
                        <div
                          key={item.tool.slug}
                          data-index={idx}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => executeItem(item)}
                          className={`group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 transition duration-150 ${
                            active
                              ? "bg-[#EEF2FF] text-[#111827] dark:bg-[#22252F] dark:text-[#F3F4F6]"
                              : "text-[#111827] hover:bg-[#F8F9FB] dark:text-[#F3F4F6] dark:hover:bg-[#22252F]/60"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                                active
                                  ? "border-[#6366F1]/30 bg-[#6366F1] text-white"
                                  : "border-[#E5E7EB] bg-[#F8F9FB] text-[#6B7280] dark:border-[#2E3340] dark:bg-[#13151C] dark:text-[#A1A1AA]"
                              }`}
                            >
                              <CategoryIcon category={item.tool.category} className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-[13.5px] font-medium">
                                  {item.tool.name}
                                </span>
                                <span className="text-[11px] capitalize text-[#9CA3AF] dark:text-[#71717A]">
                                  {item.tool.category}
                                </span>
                              </div>
                              <p className="truncate text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                                {item.tool.shortDesc}
                              </p>
                            </div>
                          </div>
                          <div className="ml-3 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(item.tool.slug);
                              }}
                              aria-label="Toggle favorite"
                              className={`rounded-md p-1 transition ${
                                isFav
                                  ? "text-amber-500"
                                  : "text-[#9CA3AF] hover:text-amber-500 dark:text-[#71717A]"
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                            </button>
                            {active && (
                              <CornerDownLeft className="h-3.5 w-3.5 text-[#6366F1] dark:text-[#818CF8]" />
                            )}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        data-index={idx}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 transition duration-150 ${
                          active
                            ? "bg-[#EEF2FF] text-[#111827] dark:bg-[#22252F] dark:text-[#F3F4F6]"
                            : "text-[#111827] hover:bg-[#F8F9FB] dark:text-[#F3F4F6] dark:hover:bg-[#22252F]/60"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] text-[#6B7280] dark:border-[#2E3340] dark:bg-[#13151C] dark:text-[#A1A1AA]">
                            {item.icon}
                          </div>
                          <div>
                            <div className="text-[13.5px] font-medium">{item.label}</div>
                            <div className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
                              {item.hint}
                            </div>
                          </div>
                        </div>
                        {active && (
                          <CornerDownLeft className="h-3.5 w-3.5 text-[#6366F1] dark:text-[#818CF8]" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F8F9FB] px-4 py-2 text-[11px] text-[#6B7280] dark:border-[#2E3340] dark:bg-[#13151C] dark:text-[#71717A]">
              <div className="flex items-center gap-3.5">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>★ Pin Favorite</span>
              </div>
              <span>{TOOLS.length} local tools</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
