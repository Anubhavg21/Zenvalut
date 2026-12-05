"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ShieldCheck,
  Star,
  UploadCloud,
  X,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";
import { CATEGORY_THEMES } from "@/lib/categoryThemes";
import { dictionaries } from "@/lib/i18n";
import { formatBytes, isLargeFile } from "@/lib/utils";
import { useVaultStore } from "@/store/useVaultStore";
import { CategoryIcon } from "@/components/CategoryIcon";

export function ToolShell({
  tool,
  children,
}: {
  tool: ToolDefinition;
  children: React.ReactNode;
}) {
  const favorites = useVaultStore((s) => s.favorites);
  const toggleFavorite = useVaultStore((s) => s.toggleFavorite);
  const language = useVaultStore((s) => s.language);
  const dict = dictionaries[language];
  const isFav = favorites.includes(tool.slug);
  const cTheme = CATEGORY_THEMES[tool.category];

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-[#6B7280] dark:text-[#A1A1AA]">
          <Link
            href="/"
            className="zv-btn-ghost h-8 px-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {dict.common.backHome}
          </Link>
          <span className="text-[#E5E7EB] dark:text-[#2E3340]">/</span>
          <span>{dict.categories[tool.category]}</span>
          <span className="text-[#E5E7EB] dark:text-[#2E3340]">/</span>
          <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
            {tool.name}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-[12px] font-medium leading-[16px] text-[#059669] dark:bg-[#10B981]/15 dark:text-[#34D399]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
          {dict.common.privacyNote}
        </span>
      </div>

      {/* Tool Header */}
      <div className="zv-card flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${cTheme.iconBg} ${cTheme.iconText}`}>
            <CategoryIcon category={tool.category} className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-semibold leading-[30px] tracking-[-0.015em] text-[#111827] dark:text-[#F3F4F6]">
                {tool.name}
              </h1>
              {tool.batchSupported && (
                <span className="rounded-md bg-[#F8F9FB] px-2 py-0.5 text-[12px] font-medium text-[#6B7280] dark:bg-[#22252F] dark:text-[#A1A1AA]">
                  Batch
                </span>
              )}
              {tool.workerPowered && (
                <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[12px] font-medium text-[#6366F1] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
                  Web Worker
                </span>
              )}
            </div>
            <p className="mt-1 text-[14px] leading-[22px] text-[#6B7280] dark:text-[#A1A1AA]">
              {tool.shortDesc}
            </p>
          </div>
        </div>

        <button
          onClick={() => toggleFavorite(tool.slug)}
          className={isFav ? "zv-btn-support" : "zv-btn-secondary"}
        >
          <Star className={`h-4 w-4 ${isFav ? "fill-amber-400 text-amber-400" : ""}`} />
          {isFav ? "Favorited" : "Favorite"}
        </button>
      </div>

      {/* Main Tool Surface */}
      <div className="zv-card rounded-2xl p-6 sm:p-7">{children}</div>
    </div>
  );
}

export function ToolFileDropper({
  accept,
  multiple = false,
  files,
  onFilesChange,
  toolSlug,
  label = "Drop files here or click to browse",
  hint = "Processed strictly in browser memory.",
}: {
  accept?: string;
  multiple?: boolean;
  files: File[];
  onFilesChange: (files: File[]) => void;
  toolSlug: string;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const stagedFiles = useVaultStore((s) => s.stagedFiles);
  const clearStagedFiles = useVaultStore((s) => s.clearStagedFiles);
  const recordFiles = useVaultStore((s) => s.recordFiles);

  useEffect(() => {
    if (stagedFiles.length > 0 && files.length === 0) {
      const incoming = multiple ? stagedFiles : [stagedFiles[0]];
      onFilesChange(incoming);
      recordFiles(incoming, toolSlug);
      clearStagedFiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stagedFiles]);

  const handleIncoming = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr = Array.from(list);
    const next = multiple ? [...files, ...arr] : [arr[0]];
    onFilesChange(next);
    recordFiles(arr, toolSlug);
  };

  const hasLarge = files.some((f) => isLargeFile(f, 100));

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          handleIncoming(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-[1.5px] border-dashed px-6 py-8 text-center transition duration-150 ${
          dragging
            ? "border-[#6366F1] bg-[#EEF2FF]/70 dark:border-[#818CF8] dark:bg-[#1E1B4B]/40"
            : "border-[#E5E7EB] bg-[#F8F9FB] hover:border-[#6366F1]/60 dark:border-[#2E3340] dark:bg-[#13151C] dark:hover:border-[#818CF8]/50 dark:hover:bg-[#22252F]/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            handleIncoming(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1] dark:bg-[#1E1B4B] dark:text-[#818CF8]">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-[14px] font-medium text-[#111827] dark:text-[#F3F4F6]">
          {label}
        </p>
        <p className="mt-1 text-[12.5px] text-[#6B7280] dark:text-[#A1A1AA]">{hint}</p>
      </div>

      {hasLarge && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Large file (&gt;100 MB) detected. Processing runs in a background Web Worker.
          </span>
        </div>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-1.5 text-[12.5px] dark:border-[#2E3340] dark:bg-[#13151C]"
            >
              <span className="max-w-[200px] truncate font-medium text-[#111827] dark:text-[#F3F4F6]">
                {f.name}
              </span>
              <span className="text-[#9CA3AF] tabular-nums dark:text-[#71717A]">{formatBytes(f.size)}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFilesChange(files.filter((_, i) => i !== idx));
                }}
                aria-label="Remove file"
                className="rounded-md p-0.5 text-[#9CA3AF] hover:bg-[#E5E7EB] hover:text-[#111827] dark:text-[#71717A] dark:hover:bg-[#22252F] dark:hover:text-[#F3F4F6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
