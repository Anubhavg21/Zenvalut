"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  File as FileIcon,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import {
  CATEGORIES,
  detectToolsForFiles,
  fuzzySearchTools,
  getToolBySlug,
  TOOLS,
  type ToolCategoryId,
  type ToolDefinition,
} from "@/lib/tools";
import { CATEGORY_THEMES } from "@/lib/categoryThemes";
import { dictionaries } from "@/lib/i18n";
import { formatBytes } from "@/lib/utils";
import { useVaultStore } from "@/store/useVaultStore";
import { UniversalDropZone } from "@/components/UniversalDropZone";
import { CategoryIcon } from "@/components/CategoryIcon";

const QUICK_ACTION_SLUGS = [
  "pdf-merge",
  "image-compress",
  "pdf-editor",
  "json-studio",
  "screenshot-mockup",
  "qr-generator",
  "audio-studio",
  "invoice-generator",
];

const FEATURED_GROUPS: { category: ToolCategoryId; title: string; slugs: string[] }[] = [
  {
    category: "pdf",
    title: "Featured PDF Tools",
    slugs: ["pdf-merge", "pdf-split", "pdf-compress", "pdf-editor", "pdf-to-office", "pdf-ocr"],
  },
  {
    category: "images",
    title: "Featured Image Studio",
    slugs: ["image-editor", "image-compress", "image-bg-remove", "screenshot-mockup", "image-resize", "image-exif"],
  },
  {
    category: "data",
    title: "Featured Data & Developer",
    slugs: ["csv-studio", "json-studio", "data-converter"],
  },
];

function ToolCard({
  tool,
  isFavorite,
  onToggleFavorite,
}: {
  tool: ToolDefinition;
  isFavorite: boolean;
  onToggleFavorite: (slug: string) => void;
}) {
  const cTheme = CATEGORY_THEMES[tool.category];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="zv-card-interactive group relative flex flex-col justify-between rounded-2xl p-5"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/tools/${tool.slug}`}
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${cTheme.iconBg} ${cTheme.iconText}`}
          >
            <CategoryIcon category={tool.category} className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={() => onToggleFavorite(tool.slug)}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            className={`rounded-lg p-1.5 transition duration-150 ${
              isFavorite
                ? "text-amber-500 opacity-100 hover:bg-amber-500/10"
                : "text-[#8C8C88] opacity-0 group-hover:opacity-100 hover:bg-[#F1F0ED] hover:text-amber-500 dark:text-[#737373] dark:hover:bg-[#2A2A2A]"
            }`}
          >
            <Star className={`h-4 w-4 ${isFavorite ? "fill-amber-400" : ""}`} />
          </button>
        </div>

        <Link href={`/tools/${tool.slug}`} className="mt-4 block">
          <h3 className="flex items-center justify-between gap-1.5 text-[16px] font-bold leading-[24px] tracking-[-0.015em] text-[#1A1A1A] transition-colors group-hover:text-[#4F46E5] dark:text-[#F5F5F5] dark:group-hover:text-[#818CF8]">
            <span className="truncate">{tool.name}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8C8C88] opacity-0 transition-all duration-200 group-hover:text-[#4F46E5] group-hover:opacity-100 dark:text-[#737373] dark:group-hover:text-[#818CF8]" />
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-[22px] text-[#5C5C5C] dark:text-[#A3A3A3]">
            {tool.shortDesc}
          </p>
        </Link>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E8E6E1]/80 pt-3 text-[12px] font-medium leading-[16px] text-[#8C8C88] dark:border-[#2F2F2F] dark:text-[#737373]">
        <span className="inline-flex items-center gap-1.5 capitalize text-[#5C5C5C] dark:text-[#A3A3A3]">
          <span className={`h-2 w-2 rounded-full ${cTheme.dot}`} />
          {tool.category}
        </span>
        <div className="flex items-center gap-2">
          {tool.batchSupported && (
            <span className="rounded-md bg-[#F7F7F5] px-2 py-0.5 text-[11px] text-[#5C5C5C] dark:bg-[#2A2A2A] dark:text-[#A3A3A3]">
              Batch
            </span>
          )}
          {tool.workerPowered && (
            <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
              Worker
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function WorkspaceHome() {
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState("");
  const toolsGridRef = useRef<HTMLElement>(null);

  const activeCategory = useVaultStore((s) => s.activeCategory);
  const setActiveCategory = useVaultStore((s) => s.setActiveCategory);
  const favorites = useVaultStore((s) => s.favorites);
  const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
  const recentFiles = useVaultStore((s) => s.recentFiles);
  const clearRecent = useVaultStore((s) => s.clearRecent);
  const setStagedFiles = useVaultStore((s) => s.setStagedFiles);
  const setCommandOpen = useVaultStore((s) => s.setCommandOpen);
  const language = useVaultStore((s) => s.language);

  const dict = dictionaries[language];

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of TOOLS) counts[t.category] = (counts[t.category] ?? 0) + 1;
    return counts;
  }, []);

  const quickActions = useMemo(
    () =>
      QUICK_ACTION_SLUGS.map((slug) => getToolBySlug(slug)).filter(
        (t): t is ToolDefinition => Boolean(t)
      ),
    []
  );

  const favoriteTools = useMemo(
    () => TOOLS.filter((t) => favorites.includes(t.slug)),
    [favorites]
  );

  const visibleTools = useMemo(() => {
    const base = localQuery.trim() ? fuzzySearchTools(localQuery) : TOOLS;
    if (activeCategory === "all") return base;
    return base.filter((t) => t.category === activeCategory);
  }, [activeCategory, localQuery]);

  const reopenRecent = (rec: (typeof recentFiles)[number]) => {
    if (rec.blob) {
      const file = new File([rec.blob], rec.name, {
        type: rec.type,
        lastModified: rec.lastModified,
      });
      setStagedFiles([file]);
      if (rec.lastToolSlug) {
        router.push(`/tools/${rec.lastToolSlug}`);
        return;
      }
      const best = detectToolsForFiles([file])[0];
      if (best) router.push(`/tools/${best.slug}`);
    }
  };

  const selectCategoryAndScroll = (catId: ToolCategoryId) => {
    setActiveCategory(catId);
    toolsGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-14 pb-16">
      {/* 1. Strong Hero Section */}
      <section className="mx-auto max-w-3xl pt-2 text-center sm:pt-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-[12px] font-medium leading-[16px] text-[#059669] dark:bg-[#10B981]/15 dark:text-[#34D399]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
          <span>{dict.privacyBadge}</span>
        </div>

        <h1 className="mt-5 text-[38px] font-extrabold leading-[46px] tracking-[-0.025em] text-[#1A1A1A] sm:text-[52px] sm:leading-[60px] dark:text-[#F5F5F5]">
          {dict.tagline}
        </h1>

        <p className="mx-auto mt-4 max-w-[56ch] text-[15.5px] leading-[24px] text-[#5C5C5C] dark:text-[#A3A3A3]">
          {dict.subTagline}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setCommandOpen(true)}
            className="zv-btn-primary"
          >
            <span>Quick Search</span>
            <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[11px]">⌘K</kbd>
          </button>
          <Link
            href="/tools/pdf-merge"
            className="zv-btn-secondary"
          >
            <span>Explore PDF Suite</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 2. Prominent Universal Drop Zone */}
      <section className="mx-auto max-w-4xl">
        <UniversalDropZone />
      </section>

      {/* 3. Quick Actions Row */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[#8C8C88] dark:text-[#737373]">
            Quick Actions
          </h2>
          <span className="text-[12px] font-medium text-[#5C5C5C] dark:text-[#A3A3A3]">
            Most-used local tools
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2">
          {quickActions.map((tool) => {
            const cTheme = CATEGORY_THEMES[tool.category];
            return (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="zv-card-interactive group flex min-w-[172px] shrink-0 items-center gap-3 rounded-xl px-3.5 py-3"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${cTheme.iconBg} ${cTheme.iconText}`}
                >
                  <CategoryIcon category={tool.category} className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-semibold leading-[18px] text-[#1A1A1A] group-hover:text-[#4F46E5] dark:text-[#F5F5F5] dark:group-hover:text-[#818CF8]">
                    {tool.name}
                  </div>
                  <div className="text-[12px] capitalize leading-[16px] text-[#8C8C88] dark:text-[#737373]">
                    {tool.category}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Recent Files + Favorites Section */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="zv-card rounded-2xl p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#5C5C5C] dark:text-[#A3A3A3]" />
              <h2 className="text-[16px] font-bold leading-[24px] tracking-[-0.015em] text-[#1A1A1A] dark:text-[#F5F5F5]">
                {dict.recentFiles}
              </h2>
            </div>
            {recentFiles.length > 0 && (
              <button
                onClick={clearRecent}
                className="zv-btn-ghost h-8 px-2 text-[12px] hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {dict.clearRecent}
              </button>
            )}
          </div>

          {recentFiles.length === 0 ? (
            <div className="flex min-h-[112px] items-center justify-center rounded-xl border border-dashed border-[#E8E6E1] bg-[#F7F7F5] px-4 text-center text-[13px] text-[#8C8C88] dark:border-[#2F2F2F] dark:bg-[#1A1A1A] dark:text-[#737373]">
              {dict.noRecent}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {recentFiles.slice(0, 6).map((rec) => (
                <button
                  key={rec.id}
                  onClick={() => reopenRecent(rec)}
                  disabled={!rec.blob}
                  className="group flex items-center gap-3 rounded-xl border border-[#E8E6E1] bg-[#F7F7F5]/70 p-2.5 text-left transition duration-150 hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 disabled:opacity-55 dark:border-[#2F2F2F] dark:bg-[#1A1A1A] dark:hover:border-[#818CF8]/40 dark:hover:bg-[#2A2A2A]"
                >
                  {rec.previewDataUrl ? (
                    <img
                      src={rec.previewDataUrl}
                      alt={rec.name}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-[#E8E6E1] dark:ring-[#2F2F2F]"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
                      <FileIcon className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[#1A1A1A] dark:text-[#F5F5F5]">
                      {rec.name}
                    </div>
                    <div className="text-[12px] text-[#8C8C88] tabular-nums dark:text-[#737373]">
                      {formatBytes(rec.size)} • {rec.blob ? "Saved locally" : "Metadata"}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="zv-card rounded-2xl p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h2 className="text-[16px] font-bold leading-[24px] tracking-[-0.015em] text-[#1A1A1A] dark:text-[#F5F5F5]">
                {dict.favorites}
              </h2>
            </div>
            <span className="text-[12px] font-medium text-[#8C8C88] tabular-nums dark:text-[#737373]">
              {favoriteTools.length} pinned
            </span>
          </div>

          {favoriteTools.length === 0 ? (
            <div className="flex min-h-[112px] items-center justify-center rounded-xl border border-dashed border-[#E8E6E1] bg-[#F7F7F5] px-4 text-center text-[13px] text-[#8C8C88] dark:border-[#2F2F2F] dark:bg-[#1A1A1A] dark:text-[#737373]">
              {dict.noFavorites}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {favoriteTools.slice(0, 6).map((tool) => {
                const cTheme = CATEGORY_THEMES[tool.category];
                return (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="group flex items-center justify-between rounded-xl border border-[#E8E6E1] bg-[#F7F7F5]/70 px-3 py-2.5 transition duration-150 hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 dark:border-[#2F2F2F] dark:bg-[#1A1A1A] dark:hover:border-[#818CF8]/40 dark:hover:bg-[#2A2A2A]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${cTheme.iconBg} ${cTheme.iconText}`}>
                        <CategoryIcon category={tool.category} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-[13px] font-medium text-[#1A1A1A] dark:text-[#F5F5F5]">
                        {tool.name}
                      </span>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#8C8C88] opacity-0 transition group-hover:text-[#4F46E5] group-hover:opacity-100 dark:text-[#737373] dark:group-hover:text-[#818CF8]" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. Category Grid */}
      <section className="space-y-5">
        <div>
          <h2 className="text-[28px] font-bold leading-[36px] tracking-[-0.025em] text-[#1A1A1A] dark:text-[#F5F5F5]">
            Browse by Category
          </h2>
          <p className="mt-1 text-[15px] leading-[24px] text-[#5C5C5C] dark:text-[#A3A3A3]">
            {TOOLS.length} specialized tools organized into {CATEGORIES.length} privacy-first suites.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((cat) => {
            const cTheme = CATEGORY_THEMES[cat.id];
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => selectCategoryAndScroll(cat.id)}
                className={`zv-card-interactive group flex flex-col justify-between rounded-2xl p-4 text-left ${
                  isActive
                    ? "ring-2 ring-[#4F46E5] dark:ring-[#818CF8]"
                    : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${cTheme.iconBg} ${cTheme.iconText}`}
                  >
                    <CategoryIcon category={cat.id} className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-[16px] tabular-nums ${cTheme.softBg} ${cTheme.badgeText}`}
                  >
                    {categoryCounts[cat.id] ?? 0} tools
                  </span>
                </div>

                <div className="mt-4">
                  <h3 className="text-[16px] font-bold leading-[24px] tracking-[-0.015em] text-[#1A1A1A] group-hover:text-[#4F46E5] dark:text-[#F5F5F5] dark:group-hover:text-[#818CF8]">
                    {dict.categories[cat.id] ?? cat.label}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-[#5C5C5C] dark:text-[#A3A3A3]">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. Featured Tools Under Major Categories */}
      <section className="space-y-8">
        {FEATURED_GROUPS.map((group) => {
          const items = group.slugs
            .map((s) => getToolBySlug(s))
            .filter((t): t is ToolDefinition => Boolean(t));
          const cTheme = CATEGORY_THEMES[group.category];
          return (
            <div key={group.category} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${cTheme.iconBg} ${cTheme.iconText}`}>
                    <CategoryIcon category={group.category} className="h-4 w-4" />
                  </span>
                  <h3 className="text-[20px] font-bold leading-[28px] tracking-[-0.02em] text-[#1A1A1A] dark:text-[#F5F5F5]">
                    {group.title}
                  </h3>
                </div>
                <button
                  onClick={() => selectCategoryAndScroll(group.category)}
                  className="zv-btn-ghost h-8 px-2.5 text-[13px] text-[#4F46E5] dark:text-[#818CF8]"
                >
                  View all {categoryCounts[group.category] ?? 0}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((tool) => (
                  <ToolCard
                    key={tool.slug}
                    tool={tool}
                    isFavorite={favorites.includes(tool.slug)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* 7. Full Tool Directory */}
      <section ref={toolsGridRef} className="space-y-6 scroll-mt-20">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E8E6E1] pb-4 md:flex-row md:items-center dark:border-[#2F2F2F]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setActiveCategory("all")}
              className={`shrink-0 rounded-[10px] px-3.5 py-2 text-[13px] font-medium leading-[18px] transition duration-150 ${
                activeCategory === "all"
                  ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                  : "text-[#5C5C5C] hover:bg-[#F1F0ED] hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
              }`}
            >
              {dict.allTools} ({TOOLS.length})
            </button>

            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`shrink-0 rounded-[10px] px-3.5 py-2 text-[13px] font-medium leading-[18px] transition duration-150 ${
                    active
                      ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                      : "text-[#5C5C5C] hover:bg-[#F1F0ED] hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
                  }`}
                >
                  {dict.categories[cat.id] ?? cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full shrink-0 md:w-60">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8C8C88] dark:text-[#737373]" />
            <input
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filter visible tools..."
              className="zv-card h-10 w-full rounded-[10px] pl-9 pr-3 text-[13px] text-[#1A1A1A] outline-none transition placeholder:text-[#8C8C88] focus:border-[#4F46E5] dark:text-[#F5F5F5] dark:placeholder:text-[#737373] dark:focus:border-[#818CF8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTools.map((tool) => (
            <ToolCard
              key={tool.slug}
              tool={tool}
              isFavorite={favorites.includes(tool.slug)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
