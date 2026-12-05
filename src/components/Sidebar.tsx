"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coffee,
  Info,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { CATEGORIES, TOOLS, type ToolCategoryId } from "@/lib/tools";
import { dictionaries } from "@/lib/i18n";
import { useVaultStore } from "@/store/useVaultStore";
import { ZenvaultLogo } from "@/components/ZenvaultLogo";
import { CategoryIcon } from "@/components/CategoryIcon";

const CATEGORY_GROUPS: { label: string; ids: ToolCategoryId[] }[] = [
  { label: "Documents & Media", ids: ["pdf", "images", "media"] },
  { label: "Data & Craft", ids: ["data", "developer", "text", "design"] },
  { label: "Vault & Essentials", ids: ["security", "business", "utilities"] },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarQuery, setSidebarQuery] = useState("");

  const collapsed = useVaultStore((s) => s.sidebarCollapsed);
  const setCollapsed = useVaultStore((s) => s.setSidebarCollapsed);
  const activeCategory = useVaultStore((s) => s.activeCategory);
  const setActiveCategory = useVaultStore((s) => s.setActiveCategory);
  const favorites = useVaultStore((s) => s.favorites);
  const language = useVaultStore((s) => s.language);
  const setSupportOpen = useVaultStore((s) => s.setSupportOpen);

  const dict = dictionaries[language];

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of TOOLS) counts[t.category] = (counts[t.category] ?? 0) + 1;
    return counts;
  }, []);

  const filteredTools = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return [];
    return TOOLS.filter(
      (t) => t.name.toLowerCase().includes(q) || t.keywords.some((k) => k.includes(q))
    ).slice(0, 7);
  }, [sidebarQuery]);

  const favoriteTools = useMemo(
    () => TOOLS.filter((t) => favorites.includes(t.slug)),
    [favorites]
  );

  const selectCategory = (cat: ToolCategoryId | "all") => {
    setActiveCategory(cat);
    if (pathname !== "/") router.push("/");
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#F1F0ED] dark:bg-[#1A1A1A]">
      <div className="flex flex-col gap-5 overflow-y-auto px-3.5 py-4">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <Link href="/" onClick={() => setActiveCategory("all")}>
            <ZenvaultLogo collapsed={collapsed} />
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg p-1.5 text-[#5C5C5C] transition duration-150 hover:bg-[#E8E6E1]/70 hover:text-[#1A1A1A] lg:inline-flex dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-[#5C5C5C] hover:bg-[#E8E6E1]/70 lg:hidden dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Find */}
        {!collapsed && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8C8C88] dark:text-[#737373]" />
            <input
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="Find a tool..."
              className="w-full rounded-[10px] border border-[#E8E6E1] bg-white py-1.5 pl-8 pr-2.5 text-[13px] leading-[18px] text-[#1A1A1A] outline-none transition duration-150 placeholder:text-[#8C8C88] focus:border-[#4F46E5] dark:border-[#2F2F2F] dark:bg-[#222222] dark:text-[#F5F5F5] dark:placeholder:text-[#737373] dark:focus:border-[#818CF8]"
            />
            {filteredTools.length > 0 && (
              <div className="zv-card mt-1.5 space-y-0.5 rounded-xl p-1">
                {filteredTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    onClick={() => {
                      setSidebarQuery("");
                      onCloseMobile();
                    }}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#1A1A1A] transition duration-150 hover:bg-[#EEF2FF] hover:text-[#4F46E5] dark:text-[#F5F5F5] dark:hover:bg-[#2A2A2A] dark:hover:text-[#818CF8]"
                  >
                    <CategoryIcon category={tool.category} className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{tool.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Workspace Home */}
        <div>
          <button
            onClick={() => selectCategory("all")}
            className={`relative flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium leading-[18px] transition duration-150 ${
              pathname === "/" && activeCategory === "all"
                ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                : "text-[#5C5C5C] hover:bg-[#E8E6E1]/60 hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
            }`}
          >
            {pathname === "/" && activeCategory === "all" && (
              <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#4F46E5] dark:bg-[#818CF8]" />
            )}
            <LayoutGrid className="h-4 w-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{dict.nav.home}</span>
                <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#5C5C5C] dark:bg-[#222222] dark:text-[#A3A3A3]">
                  {TOOLS.length}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Favorites near top */}
        {!collapsed && favoriteTools.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-3 text-[12px] font-medium leading-[16px] text-[#8C8C88] dark:text-[#737373]">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>{dict.favorites}</span>
            </div>
            <div className="space-y-0.5">
              {favoriteTools.slice(0, 5).map((tool) => {
                const active = pathname === `/tools/${tool.slug}`;
                return (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    onClick={onCloseMobile}
                    className={`relative flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[13px] font-medium leading-[18px] transition duration-150 ${
                      active
                        ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                        : "text-[#5C5C5C] hover:bg-[#E8E6E1]/60 hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#4F46E5] dark:bg-[#818CF8]" />
                    )}
                    <CategoryIcon category={tool.category} className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{tool.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Grouped Categories */}
        <div className="space-y-4">
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {!collapsed && (
                <div className="px-3 text-[12px] font-medium leading-[16px] text-[#8C8C88] dark:text-[#737373]">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.ids.map((catId) => {
                  const cat = CATEGORIES.find((c) => c.id === catId);
                  if (!cat) return null;
                  const isSelected = pathname === "/" && activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => selectCategory(cat.id)}
                      title={collapsed ? dict.categories[cat.id] : undefined}
                      className={`relative flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium leading-[18px] transition duration-150 ${
                        isSelected
                          ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                          : "text-[#5C5C5C] hover:bg-[#E8E6E1]/60 hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#4F46E5] dark:bg-[#818CF8]" />
                      )}
                      <CategoryIcon category={cat.id} className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate text-left">
                            {dict.categories[cat.id] ?? cat.label}
                          </span>
                          <span
                            className={`text-[12px] font-medium tabular-nums ${
                              isSelected
                                ? "text-[#4F46E5] dark:text-[#818CF8]"
                                : "text-[#8C8C88] dark:text-[#737373]"
                            }`}
                          >
                            {categoryCounts[cat.id] ?? 0}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom links */}
      <div className="border-t border-[#E8E6E1] p-3.5 dark:border-[#2F2F2F]">
        <div className="space-y-0.5">
          {[
            { href: "/privacy", label: dict.nav.privacy, icon: ShieldCheck, accent: "text-[#059669] dark:text-[#10B981]" },
            { href: "/about", label: dict.nav.about, icon: Info, accent: "" },
            { href: "/settings", label: dict.nav.settings, icon: Settings, accent: "" },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`relative flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[13px] font-medium leading-[18px] transition duration-150 ${
                  active
                    ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
                    : "text-[#5C5C5C] hover:bg-[#E8E6E1]/60 hover:text-[#1A1A1A] dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:text-[#F5F5F5]"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${item.accent}`} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </div>

        <button
          onClick={() => setSupportOpen(true)}
          title={collapsed ? dict.nav.support : undefined}
          className="zv-btn-support mt-3 w-full"
        >
          <Coffee className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && <span>{dict.nav.support}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-[#E8E6E1] transition-all duration-200 lg:block dark:border-[#2F2F2F] ${
          collapsed ? "w-[68px]" : "w-[248px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#121212]/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 h-full w-72 border-r border-[#E8E6E1] dark:border-[#2F2F2F]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
