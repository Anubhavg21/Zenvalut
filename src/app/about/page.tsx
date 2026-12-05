import React from "react";
import Link from "next/link";
import { Keyboard, Layers, Sparkles, Zap } from "lucide-react";
import { TOOLS, CATEGORIES } from "@/lib/tools";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-3xl font-extrabold tracking-tight">About Zenvault</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
          Zenvault unifies {TOOLS.length} precision utilities across {CATEGORIES.length} categories into a single fast, keyboard-first, zero-upload workspace. Built with Next.js 15, TypeScript, Tailwind CSS, Web Workers, OffscreenCanvas, PDF-lib, PDF.js, and IndexedDB.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            icon: Keyboard,
            title: "Keyboard-First (⌘K)",
            desc: "Press Cmd/Ctrl + K anywhere to fuzzy-search every tool, star favorites, or switch themes and languages instantly.",
          },
          {
            icon: Zap,
            title: "Universal Drop Zone",
            desc: "Drop any file anywhere in the app. Zenvault detects the MIME & extension locally and suggests the exact tools.",
          },
          {
            icon: Layers,
            title: "Batch First-Class",
            desc: "Compress, convert, watermark, split, or scrub dozens of files at once and download them as a single ZIP.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Icon className="mb-3 h-5 w-5 text-indigo-500" />
              <h2 className="text-sm font-bold">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-indigo-500" />
          <span className="text-sm font-medium">
            Ready to process PDFs, images, data, or media with zero uploads?
          </span>
        </div>
        <Link
          href="/"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Open Workspace
        </Link>
      </div>
    </div>
  );
}
