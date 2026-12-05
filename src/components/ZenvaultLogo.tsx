import React from "react";
import { cn } from "@/lib/utils";

export function ZenvaultLogo({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-900 text-white shadow-sm ring-1 ring-slate-900/10 dark:bg-indigo-600 dark:ring-white/15">
        <svg
          viewBox="0 0 64 64"
          className="h-4.5 w-4.5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M19 21H45L20 43H45"
            stroke="currentColor"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="45" cy="21" r="2.8" fill="#818cf8" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-zinc-100">
            Zenvault
          </span>
        </div>
      )}
    </div>
  );
}
