"use client";

import React, { useEffect, useState } from "react";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Download,
  Loader2,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { runPdfWorker } from "@/lib/workerClient";
import { renderAllPdfThumbnails, renderPdfPageToCanvas } from "@/lib/pdfClient";
import { downloadBlob, formatBytes } from "@/lib/utils";

export function PdfMergeTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const counts: Record<string, number> = {};
      for (const f of files) {
        try {
          const buf = await f.arrayBuffer();
          const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
          counts[`${f.name}-${f.size}-${f.lastModified}`] = doc.getPageCount();
        } catch {
          counts[`${f.name}-${f.size}-${f.lastModified}`] = 0;
        }
      }
      if (active) setPageCounts(counts);
    })();
    return () => {
      active = false;
    };
  }, [files]);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setFiles(copy);
  };

  const handleMerge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const buffers = await Promise.all(files.map((f) => f.arrayBuffer()));
      const res = await runPdfWorker({ action: "merge", buffers }, buffers);
      downloadBlob(new Blob([res[0].buffer], { type: "application/pdf" }), "zenvault-merged.pdf");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to merge PDFs");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-merge"
        label="Drop 2 or more PDF files to merge"
        hint="Reorder documents below before merging locally in a Web Worker."
      />

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Merge Order ({files.length} files)
          </p>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
            {files.map((f, idx) => {
              const key = `${f.name}-${f.size}-${f.lastModified}`;
              return (
                <div
                  key={`${key}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <span className="mr-2 font-mono text-xs text-indigo-500">#{idx + 1}</span>
                    <span className="font-medium text-slate-800 dark:text-zinc-100">{f.name}</span>
                    <span className="ml-2 text-xs text-slate-400">
                      {formatBytes(f.size)} • {pageCounts[key] ?? "…"} pages
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => move(idx, 1)}
                      disabled={idx === files.length - 1}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <button
        onClick={handleMerge}
        disabled={files.length < 2 || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? "Merging in Worker..." : "Merge & Download PDF"}
      </button>
    </div>
  );
}

export function PdfSplitTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<"ranges" | "everyN" | "all">("ranges");
  const [ranges, setRanges] = useState("1-2, 3-4");
  const [everyN, setEveryN] = useState(1);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!files[0]) {
      setTotalPages(null);
      return;
    }
    files[0].arrayBuffer().then(async (buf) => {
      try {
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        setTotalPages(doc.getPageCount());
      } catch {
        setTotalPages(null);
      }
    });
  }, [files]);

  const handleSplit = async () => {
    if (!files[0]) return;
    setBusy(true);
    setError(null);
    try {
      const buffer = await files[0].arrayBuffer();
      const parts = await runPdfWorker(
        { action: "split", buffer, mode, ranges, everyN },
        [buffer]
      );
      if (parts.length === 1) {
        downloadBlob(new Blob([parts[0].buffer], { type: "application/pdf" }), parts[0].name);
      } else {
        const zip = new JSZip();
        parts.forEach((p) => zip.file(p.name, p.buffer));
        const blob = await zip.generateAsync({ type: "blob" });
        downloadBlob(blob, "zenvault-split-pdfs.zip");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Split failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-split"
        label="Drop a PDF file to split"
      />

      {totalPages !== null && (
        <div className="rounded-xl bg-indigo-50/70 px-4 py-2.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
          Detected {totalPages} pages in {files[0]?.name}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { id: "ranges", title: "Custom Ranges", desc: "e.g. 1-3, 4-8, 10" },
          { id: "everyN", title: "Fixed Intervals", desc: "Split every N pages" },
          { id: "all", title: "Burst All Pages", desc: "1 PDF per page (ZIP)" },
        ].map((opt) => (
          <button
            key={opt.id}
            onClick={() => setMode(opt.id as typeof mode)}
            className={`rounded-xl border p-3 text-left transition ${
              mode === opt.id
                ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/40"
                : "border-slate-200 dark:border-zinc-800"
            }`}
          >
            <div className="text-sm font-semibold">{opt.title}</div>
            <div className="text-xs text-slate-500 dark:text-zinc-400">{opt.desc}</div>
          </button>
        ))}
      </div>

      {mode === "ranges" && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Page Ranges (comma-separated)
          </label>
          <input
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            placeholder="1-3, 4-6"
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      )}

      {mode === "everyN" && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Pages per file
          </label>
          <input
            type="number"
            min={1}
            value={everyN}
            onChange={(e) => setEveryN(Math.max(1, Number(e.target.value)))}
            className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      )}

      {error && <p className="text-xs text-rose-500">{error}</p>}

      <button
        onClick={handleSplit}
        disabled={!files[0] || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
        {busy ? "Splitting..." : "Split & Download"}
      </button>
    </div>
  );
}

export function PdfCompressTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [preset, setPreset] = useState<"lossless" | "balanced" | "compact">("balanced");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<
    { name: string; originalSize: number; compressedSize: number; blob: Blob }[]
  >([]);

  const handleCompress = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setResults([]);
    const outList: typeof results = [];

    try {
      for (const file of files) {
        const buf = await file.arrayBuffer();
        if (preset === "lossless") {
          const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
          const clean = await PDFDocument.create();
          const copied = await clean.copyPages(doc, doc.getPageIndices());
          copied.forEach((p) => clean.addPage(p));
          const saved = await clean.save({ useObjectStreams: true });
          const blob = new Blob([new Uint8Array(saved)], { type: "application/pdf" });
          outList.push({
            name: file.name.replace(/\.pdf$/i, "") + "-optimized.pdf",
            originalSize: file.size,
            compressedSize: blob.size,
            blob,
          });
        } else {
          // Raster resampling compression for heavy image PDFs
          const scale = preset === "balanced" ? 1.35 : 1.0;
          const quality = preset === "balanced" ? 0.72 : 0.5;
          const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
          const pageCount = srcDoc.getPageCount();
          const outDoc = await PDFDocument.create();

          for (let p = 1; p <= pageCount; p++) {
            const { canvas } = await renderPdfPageToCanvas(buf, p, scale);
            const jpegBlob = await new Promise<Blob>((res) =>
              canvas.toBlob((b) => res(b!), "image/jpeg", quality)
            );
            const jpgBytes = await jpegBlob.arrayBuffer();
            const jpg = await outDoc.embedJpg(jpgBytes);
            const origPage = srcDoc.getPage(p - 1);
            const { width, height } = origPage.getSize();
            const newPage = outDoc.addPage([width, height]);
            newPage.drawImage(jpg, { x: 0, y: 0, width, height });
          }

          const saved = await outDoc.save({ useObjectStreams: true });
          const blob = new Blob([new Uint8Array(saved)], { type: "application/pdf" });
          outList.push({
            name: file.name.replace(/\.pdf$/i, "") + "-compressed.pdf",
            originalSize: file.size,
            compressedSize: blob.size,
            blob,
          });
        }
      }
      setResults(outList);
    } finally {
      setBusy(false);
    }
  };

  const downloadAll = async () => {
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].name);
    } else if (results.length > 1) {
      const zip = new JSZip();
      results.forEach((r) => zip.file(r.name, r.blob));
      downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-compressed-pdfs.zip");
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-compress"
        label="Drop one or more PDFs to compress (Batch supported)"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            id: "lossless",
            title: "Lossless Stream Rebuild",
            desc: "Preserves selectable text & vectors; removes unused objects.",
          },
          {
            id: "balanced",
            title: "Balanced (Recommended)",
            desc: "Resamples pages at 1.35x JPEG 72% — ideal for scanned/photo PDFs.",
          },
          {
            id: "compact",
            title: "Maximum Compression",
            desc: "Smallest size (1.0x JPEG 50%) for fast email sharing.",
          },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => setPreset(p.id as typeof preset)}
            className={`rounded-xl border p-3.5 text-left transition ${
              preset === p.id
                ? "border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40"
                : "border-slate-200 dark:border-zinc-800"
            }`}
          >
            <div className="text-sm font-semibold">{p.title}</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{p.desc}</p>
          </button>
        ))}
      </div>

      <button
        onClick={handleCompress}
        disabled={files.length === 0 || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {busy ? "Compressing..." : "Compress Locally"}
      </button>

      {results.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Compression Results
            </span>
            <button
              onClick={downloadAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-3.5 w-3.5" />
              {results.length > 1 ? "Download All (ZIP)" : "Download PDF"}
            </button>
          </div>
          <div className="space-y-2">
            {results.map((r, i) => {
              const pct = Math.round((1 - r.compressedSize / r.originalSize) * 100);
              return (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2 text-xs dark:bg-zinc-900"
                >
                  <span className="font-medium">{r.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">
                      {formatBytes(r.originalSize)} → {formatBytes(r.compressedSize)}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      {pct > 0 ? `-${pct}%` : "Optimized"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function PdfOrganizeTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<
    { index: number; rotation: number; thumb: string; selected: boolean }[]
  >([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!files[0]) {
      setPages([]);
      return;
    }
    let active = true;
    setLoadingThumbs(true);
    files[0].arrayBuffer().then(async (buf) => {
      try {
        const thumbs = await renderAllPdfThumbnails(buf, 0.35, 80);
        if (active) {
          setPages(
            thumbs.map((t, i) => ({
              index: i,
              rotation: 0,
              thumb: t.dataUrl,
              selected: false,
            }))
          );
        }
      } finally {
        if (active) setLoadingThumbs(false);
      }
    });
    return () => {
      active = false;
    };
  }, [files]);

  const rotatePage = (pos: number, delta: number) => {
    setPages((prev) =>
      prev.map((p, i) => (i === pos ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p))
    );
  };

  const movePage = (pos: number, delta: -1 | 1) => {
    const target = pos + delta;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    [copy[pos], copy[target]] = [copy[target], copy[pos]];
    setPages(copy);
  };

  const exportPages = async (onlySelected: boolean) => {
    if (!files[0]) return;
    const list = onlySelected ? pages.filter((p) => p.selected) : pages;
    if (list.length === 0) return;
    setBusy(true);
    try {
      const buffer = await files[0].arrayBuffer();
      const res = await runPdfWorker(
        {
          action: "organize",
          buffer,
          pages: list.map((p) => ({ index: p.index, rotation: p.rotation })),
        },
        [buffer]
      );
      downloadBlob(
        new Blob([res[0].buffer], { type: "application/pdf" }),
        onlySelected ? "extracted-pages.pdf" : "organized.pdf"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-organize"
        label="Drop a PDF to rotate, reorder, delete, or extract pages"
      />

      {loadingThumbs && (
        <div className="flex items-center gap-2 text-xs text-indigo-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Rendering local page thumbnails...
        </div>
      )}

      {pages.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate All +90°
              </button>
              <button
                onClick={() =>
                  setPages((prev) => prev.map((p) => ({ ...p, selected: !prev.every((x) => x.selected) })))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                Toggle Select All
              </button>
            </div>
            <div className="flex gap-2">
              {pages.some((p) => p.selected) && (
                <button
                  onClick={() => exportPages(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Extract Selected ({pages.filter((p) => p.selected).length})
                </button>
              )}
              <button
                onClick={() => exportPages(false)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Save Organized PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {pages.map((p, idx) => (
              <div
                key={`${p.index}-${idx}`}
                className={`group rounded-xl border p-2 transition ${
                  p.selected
                    ? "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20 dark:bg-indigo-950/30"
                    : "border-slate-200 bg-slate-50/50 dark:border-zinc-800 dark:bg-zinc-950/60"
                }`}
              >
                <div
                  onClick={() =>
                    setPages((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, selected: !item.selected } : item))
                    )
                  }
                  className="relative flex aspect-[3/4] cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-white dark:bg-zinc-900"
                >
                  <img
                    src={p.thumb}
                    alt={`Page ${p.index + 1}`}
                    style={{ transform: `rotate(${p.rotation}deg)` }}
                    className="max-h-full max-w-full object-contain transition-transform"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {p.index + 1}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-0.5">
                  <button
                    onClick={() => movePage(idx, -1)}
                    disabled={idx === 0}
                    title="Move earlier"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-zinc-800"
                  >
                    ←
                  </button>
                  <button
                    onClick={() => rotatePage(idx, -90)}
                    title="Rotate left"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => rotatePage(idx, 90)}
                    title="Rotate right"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setPages((prev) => prev.filter((_, i) => i !== idx))}
                    title="Delete page"
                    className="rounded p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => movePage(idx, 1)}
                    disabled={idx === pages.length - 1}
                    title="Move later"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-zinc-800"
                  >
                    →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function PdfWatermarkTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.22);
  const [pageNumbers, setPageNumbers] = useState(true);
  const [headerText, setHeaderText] = useState("");
  const [footerText, setFooterText] = useState("");
  const [cropMarginPt, setCropMarginPt] = useState(0);
  const [busy, setBusy] = useState(false);

  const handleApply = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const f of files) {
        const buffer = await f.arrayBuffer();
        const res = await runPdfWorker(
          {
            action: "watermark",
            buffer,
            watermarkText,
            watermarkOpacity,
            pageNumbers,
            headerText,
            footerText,
            cropMarginPt,
          },
          [buffer]
        );
        if (files.length === 1) {
          downloadBlob(
            new Blob([res[0].buffer], { type: "application/pdf" }),
            f.name.replace(/\.pdf$/i, "") + "-stamped.pdf"
          );
          return;
        }
        zip.file(f.name.replace(/\.pdf$/i, "") + "-stamped.pdf", res[0].buffer);
      }
      downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-stamped-pdfs.zip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-watermark"
        label="Drop PDFs to add watermark, page numbers, headers/footers, or crop"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Diagonal Watermark Text
          </label>
          <input
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Watermark Opacity ({Math.round(watermarkOpacity * 100)}%)
          </label>
          <input
            type="range"
            min={0.05}
            max={0.8}
            step={0.05}
            value={watermarkOpacity}
            onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
            className="mt-2 w-full accent-indigo-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Header Text (Optional)
          </label>
          <input
            value={headerText}
            onChange={(e) => setHeaderText(e.target.value)}
            placeholder="e.g. Internal Report 2026"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Footer Text (Optional)
          </label>
          <input
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            placeholder="e.g. Prepared locally in Zenvault"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Crop All Margins (pt): {cropMarginPt}pt
          </label>
          <input
            type="range"
            min={0}
            max={72}
            step={4}
            value={cropMarginPt}
            onChange={(e) => setCropMarginPt(Number(e.target.value))}
            className="mt-2 w-full accent-indigo-600"
          />
        </div>

        <label className="flex items-center gap-2.5 self-end pb-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={pageNumbers}
            onChange={(e) => setPageNumbers(e.target.checked)}
            className="h-4 w-4 rounded accent-indigo-600"
          />
          Add &ldquo;Page X of Y&rdquo; bottom-right numbers
        </label>
      </div>

      <button
        onClick={handleApply}
        disabled={files.length === 0 || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? "Stamping PDF..." : "Apply & Download"}
      </button>
    </div>
  );
}
