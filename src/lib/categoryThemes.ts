import type { ToolCategoryId } from "@/lib/tools";

export interface CategoryTheme {
  dot: string;
  iconBg: string;
  iconText: string;
  softBg: string;
  badgeText: string;
}

export const CATEGORY_THEMES: Record<ToolCategoryId, CategoryTheme> = {
  pdf: {
    dot: "bg-rose-500",
    iconBg: "bg-rose-50 dark:bg-rose-500/15",
    iconText: "text-rose-600 dark:text-rose-400",
    softBg: "bg-rose-50/70 dark:bg-rose-500/10",
    badgeText: "text-rose-700 dark:text-rose-300",
  },
  images: {
    dot: "bg-indigo-500",
    iconBg: "bg-[#EEF2FF] dark:bg-[#1E1B4B]",
    iconText: "text-[#6366F1] dark:text-[#818CF8]",
    softBg: "bg-[#EEF2FF]/70 dark:bg-[#1E1B4B]/60",
    badgeText: "text-[#4F46E5] dark:text-[#818CF8]",
  },
  data: {
    dot: "bg-emerald-500",
    iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
    iconText: "text-emerald-600 dark:text-emerald-400",
    softBg: "bg-emerald-50/70 dark:bg-emerald-500/10",
    badgeText: "text-emerald-700 dark:text-emerald-300",
  },
  developer: {
    dot: "bg-violet-500",
    iconBg: "bg-violet-50 dark:bg-violet-500/15",
    iconText: "text-violet-600 dark:text-violet-400",
    softBg: "bg-violet-50/70 dark:bg-violet-500/10",
    badgeText: "text-violet-700 dark:text-violet-300",
  },
  text: {
    dot: "bg-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-500/15",
    iconText: "text-amber-600 dark:text-amber-400",
    softBg: "bg-amber-50/70 dark:bg-amber-500/10",
    badgeText: "text-amber-700 dark:text-amber-300",
  },
  design: {
    dot: "bg-pink-500",
    iconBg: "bg-pink-50 dark:bg-pink-500/15",
    iconText: "text-pink-600 dark:text-pink-400",
    softBg: "bg-pink-50/70 dark:bg-pink-500/10",
    badgeText: "text-pink-700 dark:text-pink-300",
  },
  media: {
    dot: "bg-sky-500",
    iconBg: "bg-sky-50 dark:bg-sky-500/15",
    iconText: "text-sky-600 dark:text-sky-400",
    softBg: "bg-sky-50/70 dark:bg-sky-500/10",
    badgeText: "text-sky-700 dark:text-sky-300",
  },
  security: {
    dot: "bg-slate-600 dark:bg-slate-400",
    iconBg: "bg-slate-100 dark:bg-slate-500/15",
    iconText: "text-slate-700 dark:text-slate-300",
    softBg: "bg-slate-100/80 dark:bg-slate-500/10",
    badgeText: "text-slate-700 dark:text-slate-300",
  },
  business: {
    dot: "bg-teal-500",
    iconBg: "bg-teal-50 dark:bg-teal-500/15",
    iconText: "text-teal-600 dark:text-teal-400",
    softBg: "bg-teal-50/70 dark:bg-teal-500/10",
    badgeText: "text-teal-700 dark:text-teal-300",
  },
  utilities: {
    dot: "bg-cyan-500",
    iconBg: "bg-cyan-50 dark:bg-cyan-500/15",
    iconText: "text-cyan-600 dark:text-cyan-400",
    softBg: "bg-cyan-50/70 dark:bg-cyan-500/10",
    badgeText: "text-cyan-700 dark:text-cyan-300",
  },
};
