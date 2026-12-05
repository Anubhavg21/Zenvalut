"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Globe,
  Menu,
  Monitor,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UploadCloud,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { CommandPalette } from "@/components/CommandPalette";
import { SupportModal } from "@/components/SupportModal";
import { dictionaries } from "@/lib/i18n";
import { useVaultStore } from "@/store/useVaultStore";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalDragging, setGlobalDragging] = useState(false);

  const setCommandOpen = useVaultStore((s) => s.setCommandOpen);
  const theme = useVaultStore((s) => s.theme);
  const setTheme = useVaultStore((s) => s.setTheme);
  const language = useVaultStore((s) => s.language);
  const setLanguage = useVaultStore((s) => s.setLanguage);
  const setStagedFiles = useVaultStore((s) => s.setStagedFiles);
  const recordFiles = useVaultStore((s) => s.recordFiles);

  const dict = dictionaries[language];

  useEffect(() => {
    let dragCounter = 0;

    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) {
        dragCounter++;
        setGlobalDragging(true);
      }
    };

    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
    };

    const onDragLeave = () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setGlobalDragging(false);
    };

    const onDrop = async (e: DragEvent) => {
      dragCounter = 0;
      setGlobalDragging(false);
      if (e.defaultPrevented) return;
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        setStagedFiles(files);
        await recordFiles(files);
        if (pathname !== "/" && !pathname.startsWith("/tools/")) {
          router.push("/");
        }
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [pathname, router, setStagedFiles, recordFiles]);

  const cycleTheme = () => {
    const order: ("system" | "light" | "dark")[] = ["system", "light", "dark"];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#1A1A1A] dark:bg-[#121212] dark:text-[#F5F5F5]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E8E6E1] bg-[#F7F7F5]/85 px-6 backdrop-blur-xl sm:px-8 lg:px-10 dark:border-[#2F2F2F] dark:bg-[#121212]/85">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="zv-btn-ghost h-10 w-10 p-0 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              onClick={() => setCommandOpen(true)}
              className="zv-card group flex h-10 w-full max-w-[380px] items-center justify-between gap-3 rounded-[10px] px-3.5 text-left text-[13px] text-[#5C5C5C] transition duration-150 hover:border-[#4F46E5]/50 dark:text-[#A3A3A3] dark:hover:bg-[#2A2A2A] dark:hover:border-[#818CF8]/50"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="h-4 w-4 shrink-0 text-[#8C8C88] transition group-hover:text-[#4F46E5] dark:text-[#737373] dark:group-hover:text-[#818CF8]" />
                <span className="truncate">{dict.searchPlaceholder}</span>
              </span>
              <kbd className="hidden shrink-0 rounded-md border border-[#E8E6E1] bg-[#F7F7F5] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#5C5C5C] sm:inline-block dark:border-[#2F2F2F] dark:bg-[#1A1A1A] dark:text-[#A3A3A3]">
                {dict.commandHint}
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/privacy"
              className="hidden items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-[12px] font-medium leading-[16px] text-[#059669] transition hover:brightness-95 md:inline-flex dark:bg-[#10B981]/15 dark:text-[#34D399]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
              <span>{dict.privacyBadge}</span>
            </Link>

            <button
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              title="Switch Language (English / Hindi)"
              className="zv-btn-secondary h-10 px-3"
            >
              <Globe className="h-3.5 w-3.5 text-[#5C5C5C] dark:text-[#A3A3A3]" />
              <span>{language === "en" ? "EN" : "हिं"}</span>
            </button>

            <button
              onClick={cycleTheme}
              title={`Theme: ${theme}`}
              aria-label="Cycle theme"
              className="zv-btn-secondary h-10 w-10 px-0"
            >
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-[#818CF8]" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Monitor className="h-4 w-4 text-[#5C5C5C] dark:text-[#A3A3A3]" />
              )}
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-6 py-8 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1160px]">{children}</div>
        </main>

        {/* Footer */}
        <footer className="border-t border-[#E8E6E1] bg-[#F1F0ED]/60 px-6 py-5 text-[13px] text-[#5C5C5C] dark:border-[#2F2F2F] dark:bg-[#1A1A1A]/60 dark:text-[#A3A3A3]">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#059669] dark:bg-[#10B981]" />
              <span>
                <strong className="font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                  Zenvault
                </strong>{" "}
                — {dict.tagline}
              </span>
            </div>
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="transition hover:text-[#4F46E5] dark:hover:text-[#818CF8]">
                {dict.nav.privacy}
              </Link>
              <Link href="/about" className="transition hover:text-[#4F46E5] dark:hover:text-[#818CF8]">
                {dict.nav.about}
              </Link>
              <Link href="/settings" className="transition hover:text-[#4F46E5] dark:hover:text-[#818CF8]">
                {dict.nav.settings}
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Drag Overlay */}
      {globalDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#121212]/50 backdrop-blur-md">
          <div className="zv-card flex flex-col items-center rounded-2xl px-12 py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-[16px] font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              Drop files into Zenvault
            </p>
            <p className="mt-1 text-[13px] text-[#5C5C5C] dark:text-[#A3A3A3]">
              100% client-side processing — files never leave your device
            </p>
          </div>
        </div>
      )}

      <CommandPalette />
      <SupportModal />
    </div>
  );
}
