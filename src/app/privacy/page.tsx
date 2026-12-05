import React from "react";
import Link from "next/link";
import { Cpu, Database, Lock, ShieldCheck, WifiOff } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white p-8 dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-zinc-900">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Zero-Upload Architecture
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
          Your files never leave your device. Period.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
          Unlike cloud converters that upload your tax forms, contracts, photos, and spreadsheets to remote servers, Zenvault executes 100% of its processing directly inside your browser&apos;s sandbox.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          {
            icon: Cpu,
            title: "Web Workers & OffscreenCanvas",
            desc: "PDF merging, image compression, and SHA-256/512 hashing run in isolated local worker threads — zero network requests.",
          },
          {
            icon: Lock,
            title: "WebCrypto API",
            desc: "Passwords, JWT verification, and AES-256-GCM encrypted PDF HTML vaults use your browser's native cryptographic primitives.",
          },
          {
            icon: Database,
            title: "Local IndexedDB Vault",
            desc: "Favorites, theme preferences, and recent file previews are saved exclusively in your browser's IndexedDB. Clear everything in Settings with one click.",
          },
          {
            icon: WifiOff,
            title: "Offline PWA Ready",
            desc: "After your first load, Zenvault caches its app shell and PDF.js worker locally so you can work on airplanes or air-gapped networks.",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Icon className="mb-3 h-6 w-6 text-indigo-500" />
              <h2 className="text-base font-bold">{card.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                {card.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Back to Zenvault Workspace
        </Link>
      </div>
    </div>
  );
}
