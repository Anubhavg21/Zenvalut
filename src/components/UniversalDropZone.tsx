"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  FileCheck2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { detectToolsForFiles } from "@/lib/tools";
import { CATEGORY_THEMES } from "@/lib/categoryThemes";
import { formatBytes, isLargeFile } from "@/lib/utils";
import { useVaultStore } from "@/store/useVaultStore";
import { dictionaries } from "@/lib/i18n";
import { CategoryIcon } from "@/components/CategoryIcon";

const FORMAT_PILLS = ["PDF", "PNG / WebP", "CSV / JSON", "DOCX", "Audio / Video", "ZIP"];

export function UniversalDropZone({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const stagedFiles = useVaultStore((s) => s.stagedFiles);
  const setStagedFiles = useVaultStore((s) => s.setStagedFiles);
  const clearStagedFiles = useVaultStore((s) => s.clearStagedFiles);
  const recordFiles = useVaultStore((s) => s.recordFiles);
  const language = useVaultStore((s) => s.language);
  const dict = dictionaries[language];

  const recommendations = useMemo(
    () => detectToolsForFiles(stagedFiles).slice(0, 8),
    [stagedFiles]
  );

  const hasLarge = useMemo(
    () => stagedFiles.some((f) => isLargeFile(f, 100)),
    [stagedFiles]
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setStagedFiles(files);
    await recordFiles(files);
  };

  return (
    <div className="space-y-4">
      <div className="zv-card rounded-2xl p-2.5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`group relative cursor-pointer overflow-hidden rounded-xl border-[1.5px] border-dashed transition-all duration-200 ${
            compact ? "px-6 py-7" : "px-6 py-10 sm:px-10 sm:py-11"
          } ${
            dragging
              ? "border-[#4F46E5] bg-[#EEF2FF]/75 dark:border-[#818CF8] dark:bg-[#1E1B4B]/40"
              : "border-[#E8E6E1] bg-[#F7F7F5]/75 hover:border-[#4F46E5]/60 hover:bg-[#EEF2FF]/35 dark:border-[#2F2F2F] dark:bg-[#1A1A1A]/75 dark:hover:border-[#818CF8]/50 dark:hover:bg-[#2A2A2A]/60"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="pointer-events-none mx-auto flex max-w-xl flex-col items-center text-center">
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:-translate-y-0.5 ${
                dragging
                  ? "bg-[#4F46E5] text-white shadow-md shadow-indigo-500/25"
                  : "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]"
              }`}
            >
              <UploadCloud className="h-6 w-6" />
            </div>

            <h2 className="text-[17px] font-bold leading-[24px] tracking-[-0.015em] text-[#1A1A1A] dark:text-[#F5F5F5]">
              {dict.dropZoneTitle}
            </h2>
            <p className="mt-1.5 text-[14px] leading-[22px] text-[#5C5C5C] dark:text-[#A3A3A3]">
              {dict.dropZoneSubtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {FORMAT_PILLS.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-lg border border-[#E8E6E1] bg-white px-2.5 py-1 text-[12px] font-medium leading-[16px] text-[#5C5C5C] dark:border-[#2F2F2F] dark:bg-[#222222] dark:text-[#A3A3A3]"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Trust caption */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] font-medium leading-[18px] text-[#5C5C5C] dark:text-[#A3A3A3]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
          {dict.dropZoneHint}
        </span>
        <span className="hidden text-[#E8E6E1] sm:inline dark:text-[#2F2F2F]">•</span>
        <span>{dict.common.batchReady}</span>
      </div>

      {/* Smart Recommendations */}
      <AnimatePresence>
        {stagedFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="zv-card rounded-2xl p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E6E1] pb-4 dark:border-[#2F2F2F]">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold leading-[24px] text-[#1A1A1A] dark:text-[#F5F5F5]">
                    {dict.recommendedTools} ({stagedFiles.length}{" "}
                    {stagedFiles.length === 1 ? "file" : "files"})
                  </h3>
                  <p className="text-[13px] leading-[18px] text-[#5C5C5C] dark:text-[#A3A3A3]">
                    Click any tool below to launch immediately with your local files loaded.
                  </p>
                </div>
              </div>
              <button
                onClick={clearStagedFiles}
                className="zv-btn-ghost h-9 px-2.5"
              >
                <X className="h-4 w-4" />
                Clear
              </button>
            </div>

            {hasLarge && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-[13px] text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{dict.common.largeFileWarning}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {stagedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-[#F7F7F5] px-3 py-1.5 text-[13px] dark:border-[#2F2F2F] dark:bg-[#1A1A1A]"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                  <span className="max-w-[180px] truncate font-medium text-[#1A1A1A] dark:text-[#F5F5F5]">
                    {file.name}
                  </span>
                  <span className="text-[#8C8C88] tabular-nums dark:text-[#737373]">{formatBytes(file.size)}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recommendations.map((tool) => {
                const cTheme = CATEGORY_THEMES[tool.category];
                return (
                  <button
                    key={tool.slug}
                    onClick={() => router.push(`/tools/${tool.slug}`)}
                    className="zv-card-interactive group flex items-start justify-between rounded-xl p-3.5 text-left"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${cTheme.iconBg} ${cTheme.iconText}`}>
                          <CategoryIcon category={tool.category} className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate text-[14px] font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                          {tool.name}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[12px] leading-[16px] text-[#5C5C5C] dark:text-[#A3A3A3]">
                        {tool.shortDesc}
                      </p>
                    </div>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[#8C8C88] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4F46E5] dark:text-[#737373] dark:group-hover:text-[#818CF8]" />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
