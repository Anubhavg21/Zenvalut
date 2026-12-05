"use client";

import React, { useEffect, useRef, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { diffLines } from "diff";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  EyeOff,
  Loader2,
  Lock,
  PenTool,
  Plus,
  ScanText,
  Shield,
  Type,
  Wrench,
} from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { extractPdfTextByPage, renderPdfPageToCanvas } from "@/lib/pdfClient";
import { runPdfWorker } from "@/lib/workerClient";
import { downloadBlob, downloadText } from "@/lib/utils";

interface PdfAnnotation {
  id: string;
  page: number;
  kind: "text" | "highlight" | "signature";
  xPct: number;
  yPct: number;
  wPct?: number;
  hPct?: number;
  text?: string;
  dataUrl?: string;
}

export function PdfEditorTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagePreview, setPagePreview] = useState<string>("");
  const [toolMode, setToolMode] = useState<"text" | "highlight" | "signature">("text");
  const [textDraft, setTextDraft] = useState("Approved");
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
  const [busy, setBusy] = useState(false);

  // Signature pad
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingSig = useRef(false);
  const [sigDataUrl, setSigDataUrl] = useState<string>("");

  useEffect(() => {
    if (!files[0]) {
      setPageCount(0);
      setPagePreview("");
      return;
    }
    let active = true;
    files[0].arrayBuffer().then(async (buf) => {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (!active) return;
      setPageCount(doc.getPageCount());
      setCurrentPage(1);
      setAnnotations([]);
    });
    return () => {
      active = false;
    };
  }, [files]);

  useEffect(() => {
    if (!files[0] || currentPage < 1) return;
    let active = true;
    files[0].arrayBuffer().then(async (buf) => {
      const { canvas } = await renderPdfPageToCanvas(buf, currentPage, 1.35);
      if (active) setPagePreview(canvas.toDataURL("image/png"));
    });
    return () => {
      active = false;
    };
  }, [files, currentPage]);

  const startSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    drawingSig.current = true;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d")!;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#4f46e5";
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const moveSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingSig.current || !sigCanvasRef.current) return;
    const rect = sigCanvasRef.current.getBoundingClientRect();
    const ctx = sigCanvasRef.current.getContext("2d")!;
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endSig = () => {
    if (!drawingSig.current || !sigCanvasRef.current) return;
    drawingSig.current = false;
    setSigDataUrl(sigCanvasRef.current.toDataURL("image/png"));
  };

  const clearSig = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    setSigDataUrl("");
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;

    if (toolMode === "text") {
      if (!textDraft.trim()) return;
      setAnnotations((prev) => [
        ...prev,
        { id: crypto.randomUUID(), page: currentPage, kind: "text", xPct, yPct, text: textDraft },
      ]);
    } else if (toolMode === "highlight") {
      setAnnotations((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          page: currentPage,
          kind: "highlight",
          xPct,
          yPct,
          wPct: 0.22,
          hPct: 0.035,
        },
      ]);
    } else if (toolMode === "signature" && sigDataUrl) {
      setAnnotations((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          page: currentPage,
          kind: "signature",
          xPct,
          yPct,
          wPct: 0.22,
          hPct: 0.08,
          dataUrl: sigDataUrl,
        },
      ]);
    }
  };

  const handleExport = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buf = await files[0].arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();

      for (const ann of annotations) {
        const page = pages[ann.page - 1];
        if (!page) continue;
        const { width, height } = page.getSize();
        const x = ann.xPct * width;
        const yFromTop = ann.yPct * height;

        if (ann.kind === "text" && ann.text) {
          page.drawText(ann.text, {
            x,
            y: height - yFromTop,
            size: 14,
            font,
            color: rgb(0.25, 0.27, 0.85),
          });
        } else if (ann.kind === "highlight") {
          const w = (ann.wPct ?? 0.2) * width;
          const h = (ann.hPct ?? 0.03) * height;
          page.drawRectangle({
            x,
            y: height - yFromTop - h,
            width: w,
            height: h,
            color: rgb(0.99, 0.9, 0.25),
            opacity: 0.42,
          });
        } else if (ann.kind === "signature" && ann.dataUrl) {
          const pngBytes = await fetch(ann.dataUrl).then((r) => r.arrayBuffer());
          const img = await doc.embedPng(pngBytes);
          const w = (ann.wPct ?? 0.22) * width;
          const h = (ann.hPct ?? 0.08) * height;
          page.drawImage(img, {
            x,
            y: height - yFromTop - h,
            width: w,
            height: h,
          });
        }
      }

      const saved = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(saved)], { type: "application/pdf" }),
        files[0].name.replace(/\.pdf$/i, "") + "-edited.pdf"
      );
    } finally {
      setBusy(false);
    }
  };

  const pageAnns = annotations.filter((a) => a.page === currentPage);

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-editor"
        label="Drop a PDF to annotate, highlight, or sign"
      />

      {pageCount > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                1. Choose Tool & Click Page
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "text", label: "Text", icon: Type },
                  { id: "highlight", label: "Highlight", icon: PenTool },
                  { id: "signature", label: "Sign", icon: PenTool },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setToolMode(m.id as typeof toolMode)}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                        toolMode === m.id
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                          : "border-slate-200 dark:border-zinc-800"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {toolMode === "text" && (
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-medium">Text to stamp</label>
                  <input
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  />
                </div>
              )}

              {toolMode === "signature" && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Draw Signature</span>
                    <button onClick={clearSig} className="text-rose-500 hover:underline">
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={sigCanvasRef}
                    width={280}
                    height={110}
                    onPointerDown={startSig}
                    onPointerMove={moveSig}
                    onPointerUp={endSig}
                    onPointerLeave={endSig}
                    className="w-full touch-none rounded-xl border border-slate-200 bg-white dark:border-zinc-700"
                  />
                  <p className="text-[11px] text-slate-400">
                    Draw above, then click anywhere on the PDF page to stamp.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="rounded-lg border px-3 py-1 text-xs disabled:opacity-40 dark:border-zinc-700"
              >
                Prev
              </button>
              <span className="text-xs font-semibold">
                Page {currentPage} / {pageCount}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                disabled={currentPage >= pageCount}
                className="rounded-lg border px-3 py-1 text-xs disabled:opacity-40 dark:border-zinc-700"
              >
                Next
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setAnnotations((prev) => prev.slice(0, -1))}
                disabled={annotations.length === 0}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40 dark:border-zinc-800"
              >
                Undo ({annotations.length})
              </button>
              <button
                onClick={handleExport}
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Save PDF
              </button>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-zinc-800 dark:bg-zinc-950">
              {pagePreview && (
                <div
                  onClick={handleCanvasClick}
                  className="relative mx-auto inline-block cursor-crosshair shadow-xl"
                >
                  <img src={pagePreview} alt={`Page ${currentPage}`} className="block max-w-full" />
                  {pageAnns.map((ann) => (
                    <div
                      key={ann.id}
                      style={{
                        left: `${ann.xPct * 100}%`,
                        top: `${ann.yPct * 100}%`,
                        width: ann.wPct ? `${ann.wPct * 100}%` : undefined,
                        height: ann.hPct ? `${ann.hPct * 100}%` : undefined,
                      }}
                      className="pointer-events-none absolute"
                    >
                      {ann.kind === "text" && (
                        <span className="font-bold text-indigo-700 bg-white/60 px-1 rounded text-sm">
                          {ann.text}
                        </span>
                      )}
                      {ann.kind === "highlight" && (
                        <div className="h-full w-full bg-yellow-300/45" />
                      )}
                      {ann.kind === "signature" && ann.dataUrl && (
                        <img src={ann.dataUrl} alt="Signature" className="h-full w-full object-contain" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PdfRedactTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [preview, setPreview] = useState("");
  const [boxes, setBoxes] = useState<
    { page: number; xPct: number; yPct: number; wPct: number; hPct: number }[]
  >([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!files[0]) {
      setPageCount(0);
      setPreview("");
      return;
    }
    files[0].arrayBuffer().then(async (buf) => {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setPageCount(doc.getPageCount());
      setCurrentPage(1);
      setBoxes([]);
    });
  }, [files]);

  useEffect(() => {
    if (!files[0] || currentPage < 1) return;
    files[0].arrayBuffer().then(async (buf) => {
      const { canvas } = await renderPdfPageToCanvas(buf, currentPage, 1.4);
      setPreview(canvas.toDataURL("image/png"));
    });
  }, [files, currentPage]);

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setDragStart({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  };

  const onMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x2 = (e.clientX - rect.left) / rect.width;
    const y2 = (e.clientY - rect.top) / rect.height;
    const xPct = Math.min(dragStart.x, x2);
    const yPct = Math.min(dragStart.y, y2);
    const wPct = Math.abs(x2 - dragStart.x);
    const hPct = Math.abs(y2 - dragStart.y);
    setDragStart(null);
    if (wPct > 0.01 && hPct > 0.01) {
      setBoxes((prev) => [...prev, { page: currentPage, xPct, yPct, wPct, hPct }]);
    }
  };

  const exportRedacted = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buf = await files[0].arrayBuffer();
      const src = await PDFDocument.load(buf, { ignoreEncryption: true });
      const out = await PDFDocument.create();

      // Burn redactions into flattened rasterized pages so redacted text is permanently destroyed
      for (let p = 1; p <= src.getPageCount(); p++) {
        const pageBoxes = boxes.filter((b) => b.page === p);
        const origPage = src.getPage(p - 1);
        if (pageBoxes.length === 0) {
          const [copied] = await out.copyPages(src, [p - 1]);
          out.addPage(copied);
        } else {
          const { canvas } = await renderPdfPageToCanvas(buf, p, 2);
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#000000";
          for (const b of pageBoxes) {
            ctx.fillRect(
              b.xPct * canvas.width,
              b.yPct * canvas.height,
              b.wPct * canvas.width,
              b.hPct * canvas.height
            );
          }
          const pngBlob = await new Promise<Blob>((res) => canvas.toBlob((bl) => res(bl!), "image/png"));
          const pngImg = await out.embedPng(await pngBlob.arrayBuffer());
          const { width, height } = origPage.getSize();
          const newPage = out.addPage([width, height]);
          newPage.drawImage(pngImg, { x: 0, y: 0, width, height });
        }
      }

      const bytes = await out.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        files[0].name.replace(/\.pdf$/i, "") + "-redacted.pdf"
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
        toolSlug="pdf-redact"
        label="Drop a PDF to securely redact sensitive regions"
        hint="Redacted pages are flattened & burned into pixels so hidden text cannot be copied."
      />

      {pageCount > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="rounded-lg border px-3 py-1.5 dark:border-zinc-800"
              >
                Prev
              </button>
              <span className="font-semibold">
                Page {currentPage} / {pageCount}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                disabled={currentPage >= pageCount}
                className="rounded-lg border px-3 py-1.5 dark:border-zinc-800"
              >
                Next
              </button>
              <span className="ml-2 text-slate-500">
                Click & drag on the page to draw black redaction boxes ({boxes.length} total).
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setBoxes((prev) => prev.slice(0, -1))}
                disabled={boxes.length === 0}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40 dark:border-zinc-800"
              >
                Undo Box
              </button>
              <button
                onClick={exportRedacted}
                disabled={boxes.length === 0 || busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-45"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <EyeOff className="h-3.5 w-3.5" />}
                Burn Redactions & Save
              </button>
            </div>
          </div>

          {preview && (
            <div className="overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <div
                onMouseDown={onMouseDown}
                onMouseUp={onMouseUp}
                className="relative mx-auto inline-block cursor-crosshair select-none shadow-lg"
              >
                <img src={preview} alt="PDF Page" draggable={false} className="block max-w-full" />
                {boxes
                  .filter((b) => b.page === currentPage)
                  .map((b, i) => (
                    <div
                      key={i}
                      style={{
                        left: `${b.xPct * 100}%`,
                        top: `${b.yPct * 100}%`,
                        width: `${b.wPct * 100}%`,
                        height: `${b.hPct * 100}%`,
                      }}
                      className="pointer-events-none absolute bg-black"
                    />
                  ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PdfCompareTool() {
  const [fileA, setFileA] = useState<File[]>([]);
  const [fileB, setFileB] = useState<File[]>([]);
  const [diffResult, setDiffResult] = useState<{ value: string; added?: boolean; removed?: boolean }[]>([]);
  const [imgA, setImgA] = useState("");
  const [imgB, setImgB] = useState("");
  const [busy, setBusy] = useState(false);

  const runCompare = async () => {
    if (!fileA[0] || !fileB[0]) return;
    setBusy(true);
    try {
      const [bufA, bufB] = await Promise.all([fileA[0].arrayBuffer(), fileB[0].arrayBuffer()]);
      const [pagesA, pagesB] = await Promise.all([
        extractPdfTextByPage(bufA),
        extractPdfTextByPage(bufB),
      ]);
      const textA = pagesA.map((p) => `[Page ${p.pageNumber}]\n${p.rawText}`).join("\n\n");
      const textB = pagesB.map((p) => `[Page ${p.pageNumber}]\n${p.rawText}`).join("\n\n");
      setDiffResult(diffLines(textA, textB));

      const [cA, cB] = await Promise.all([
        renderPdfPageToCanvas(bufA, 1, 1.0),
        renderPdfPageToCanvas(bufB, 1, 1.0),
      ]);
      setImgA(cA.canvas.toDataURL("image/png"));
      setImgB(cB.canvas.toDataURL("image/png"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ToolFileDropper
          accept=".pdf,application/pdf"
          files={fileA}
          onFilesChange={setFileA}
          toolSlug="pdf-compare"
          label="Drop Original PDF (A)"
        />
        <ToolFileDropper
          accept=".pdf,application/pdf"
          files={fileB}
          onFilesChange={setFileB}
          toolSlug="pdf-compare"
          label="Drop Modified PDF (B)"
        />
      </div>

      <button
        onClick={runCompare}
        disabled={!fileA[0] || !fileB[0] || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        Compare PDFs
      </button>

      {imgA && imgB && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <p className="mb-2 text-xs font-semibold">Page 1 — Original (A)</p>
            <img src={imgA} alt="PDF A" className="w-full rounded-lg border dark:border-zinc-800" />
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <p className="mb-2 text-xs font-semibold">Page 1 — Modified (B)</p>
            <img src={imgB} alt="PDF B" className="w-full rounded-lg border dark:border-zinc-800" />
          </div>
        </div>
      )}

      {diffResult.length > 0 && (
        <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
          {diffResult.map((part, idx) => (
            <pre
              key={idx}
              className={`whitespace-pre-wrap px-2 py-0.5 ${
                part.added
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : part.removed
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  : "text-slate-600 dark:text-zinc-400"
              }`}
            >
              {part.added ? "+ " : part.removed ? "- " : "  "}
              {part.value}
            </pre>
          ))}
        </div>
      )}
    </div>
  );
}

export function PdfSecurityTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [info, setInfo] = useState<{ pages: number; encrypted: boolean; title: string; author: string } | null>(null);
  const [vaultPassword, setVaultPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!files[0]) {
      setInfo(null);
      return;
    }
    files[0].arrayBuffer().then(async (buf) => {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setInfo({
        pages: doc.getPageCount(),
        encrypted: doc.isEncrypted,
        title: doc.getTitle() || "(None)",
        author: doc.getAuthor() || "(None)",
      });
    });
  }, [files]);

  const handleUnlockAndClean = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buffer = await files[0].arrayBuffer();
      const res = await runPdfWorker(
        { action: "repairAndPdfA", buffer, stripMetadata: true },
        [buffer]
      );
      downloadBlob(
        new Blob([res[0].buffer], { type: "application/pdf" }),
        files[0].name.replace(/\.pdf$/i, "") + "-unlocked-clean.pdf"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEncryptVaultHtml = async () => {
    if (!files[0] || !vaultPassword) return;
    setBusy(true);
    try {
      const buf = await files[0].arrayBuffer();
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const keyMat = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(vaultPassword),
        "PBKDF2",
        false,
        ["deriveKey"]
      );
      const aesKey = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" },
        keyMat,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"]
      );
      const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, buf);
      const b64 = (arr: Uint8Array) => btoa(String.fromCharCode(...arr));
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Zenvault Encrypted PDF</title><style>body{font-family:system-ui;display:grid;place-items:center;min-height:100vh;background:#09090b;color:#f4f4f5}form{background:#18181b;padding:24px;border-radius:16px;max-width:380px;width:100%;border:1px solid #27272a}input,button{width:100%;padding:10px;border-radius:8px;margin-top:10px;box-sizing:border-box}input{background:#09090b;color:#fff;border:1px solid #3f3f46}button{background:#6366f1;color:#fff;border:0;font-weight:600;cursor:pointer}</style></head><body><form id="f"><h2>🔒 Zenvault AES-256 PDF</h2><p style="font-size:13px;color:#a1a1aa">${files[0].name}</p><input id="p" type="password" placeholder="Enter password to unlock" required><button>Unlock & Download PDF</button><p id="e" style="color:#f43f4f;font-size:12px"></p></form><script>const S="${b64(salt)}",I="${b64(iv)}",C="${b64(new Uint8Array(cipher))}";const d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));document.getElementById('f').onsubmit=async ev=>{ev.preventDefault();try{const km=await crypto.subtle.importKey("raw",new TextEncoder().encode(p.value),"PBKDF2",false,["deriveKey"]);const k=await crypto.subtle.deriveKey({name:"PBKDF2",salt:d(S),iterations:150000,hash:"SHA-256"},km,{name:"AES-GCM",length:256},false,["decrypt"]);const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:d(I)},k,d(C));const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([pt],{type:"application/pdf"}));a.download=${JSON.stringify(files[0].name)};a.click();}catch{e.textContent="Incorrect password";}}</script></body></html>`;
      downloadText(html, `${files[0].name}.vault.html`, "text/html");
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
        toolSlug="pdf-security"
        label="Drop a PDF to inspect encryption, strip restrictions, or AES-256 lock"
      />

      {info && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-4 text-xs sm:grid-cols-4 dark:border-zinc-800">
          <div>
            <div className="text-slate-400">Pages</div>
            <div className="font-semibold">{info.pages}</div>
          </div>
          <div>
            <div className="text-slate-400">Encryption Flag</div>
            <div className="font-semibold">{info.encrypted ? "Restricted" : "Standard"}</div>
          </div>
          <div>
            <div className="text-slate-400">Title</div>
            <div className="truncate font-semibold">{info.title}</div>
          </div>
          <div>
            <div className="text-slate-400">Author</div>
            <div className="truncate font-semibold">{info.author}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-zinc-800">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="h-4 w-4 text-emerald-500" />
            Unlock Restrictions & Scrub Metadata
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Rebuilds the PDF stream without owner-restriction flags or identifying Author/Creator metadata.
          </p>
          <button
            onClick={handleUnlockAndClean}
            disabled={!files[0] || busy}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            Unlock & Clean PDF
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-zinc-800">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4 text-indigo-500" />
            Zero-Knowledge AES-256 Vault Wrapper
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Encrypts your PDF with WebCrypto AES-256-GCM + PBKDF2 into a standalone offline HTML vault that unlocks with your password.
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={vaultPassword}
              onChange={(e) => setVaultPassword(e.target.value)}
              placeholder="Set strong password..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            <button
              onClick={handleEncryptVaultHtml}
              disabled={!files[0] || !vaultPassword || busy}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
            >
              Encrypt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PdfFormsTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [fields, setFields] = useState<{ name: string; type: string; value: string }[]>([]);
  const [newFieldName, setNewFieldName] = useState("Full_Name");
  const [newFieldType, setNewFieldType] = useState<"text" | "checkbox">("text");
  const [busy, setBusy] = useState(false);

  const loadForm = async (f: File) => {
    const buf = await f.arrayBuffer();
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    const form = doc.getForm();
    const list = form.getFields().map((field) => {
      const name = field.getName();
      const ctor = field.constructor.name;
      let val = "";
      try {
        if ("getText" in field && typeof (field as any).getText === "function") {
          val = (field as any).getText() || "";
        } else if ("isChecked" in field && typeof (field as any).isChecked === "function") {
          val = (field as any).isChecked() ? "true" : "false";
        }
      } catch {
        val = "";
      }
      return { name, type: ctor, value: val };
    });
    setFields(list);
  };

  useEffect(() => {
    if (files[0]) loadForm(files[0]);
    else setFields([]);
  }, [files]);

  const handleSave = async (flatten = false) => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buf = await files[0].arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const form = doc.getForm();
      for (const f of fields) {
        try {
          if (f.type.includes("CheckBox")) {
            const cb = form.getCheckBox(f.name);
            if (f.value === "true") cb.check();
            else cb.uncheck();
          } else {
            form.getTextField(f.name).setText(f.value);
          }
        } catch {
          // ignore unsupported field types
        }
      }
      if (flatten) form.flatten();
      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        files[0].name.replace(/\.pdf$/i, "") + "-form.pdf"
      );
    } finally {
      setBusy(false);
    }
  };

  const addNewFieldAndDownload = async () => {
    setBusy(true);
    try {
      const doc = files[0]
        ? await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true })
        : await PDFDocument.create();
      if (doc.getPageCount() === 0) doc.addPage([595, 842]);
      const page = doc.getPage(0);
      const form = doc.getForm();
      const yPos = Math.max(80, page.getHeight() - 120 - fields.length * 42);
      page.drawText(newFieldName, { x: 50, y: yPos + 24, size: 11 });
      if (newFieldType === "text") {
        const tf = form.createTextField(newFieldName);
        tf.addToPage(page, { x: 50, y: yPos, width: 240, height: 22 });
      } else {
        const cb = form.createCheckBox(newFieldName);
        cb.addToPage(page, { x: 50, y: yPos, width: 18, height: 18 });
      }
      const bytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "interactive-form.pdf");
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
        toolSlug="pdf-forms"
        label="Drop a PDF Form to inspect/fill fields, or create a new fillable PDF field"
      />

      {fields.length > 0 ? (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
          <h3 className="text-sm font-semibold">Detected Form Fields ({fields.length})</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {fields.map((f, idx) => (
              <div key={f.name}>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-zinc-300">
                  {f.name} <span className="text-slate-400">({f.type})</span>
                </label>
                {f.type.includes("CheckBox") ? (
                  <input
                    type="checkbox"
                    checked={f.value === "true"}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, value: e.target.checked ? "true" : "false" } : item
                        )
                      )
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                ) : (
                  <input
                    value={f.value}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => handleSave(false)}
              disabled={busy}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Save Editable Form
            </button>
            <button
              onClick={() => handleSave(true)}
              disabled={busy}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Save & Flatten (Lock Values)
            </button>
          </div>
        </div>
      ) : (
        files[0] && (
          <p className="text-xs text-slate-500">
            No existing AcroForm fields detected in this PDF. You can add a new fillable field below.
          </p>
        )
      )}

      <div className="rounded-xl border border-slate-200 p-4 space-y-3 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">Add New Interactive Field to Page 1</h3>
        <div className="flex flex-wrap gap-2">
          <input
            value={newFieldName}
            onChange={(e) => setNewFieldName(e.target.value)}
            placeholder="Field Name"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
          <select
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as "text" | "checkbox")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="text">Text Input</option>
            <option value="checkbox">Checkbox</option>
          </select>
          <button
            onClick={addNewFieldAndDownload}
            disabled={!newFieldName.trim() || busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Field & Export PDF
          </button>
        </div>
      </div>
    </div>
  );
}

export function PdfRepairTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pdfA, setPdfA] = useState(true);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [busy, setBusy] = useState(false);

  const handleRepair = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buffer = await files[0].arrayBuffer();
      const res = await runPdfWorker(
        { action: "repairAndPdfA", buffer, pdfA, title, author },
        [buffer]
      );
      downloadBlob(new Blob([res[0].buffer], { type: "application/pdf" }), res[0].name);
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
        toolSlug="pdf-repair"
        label="Drop a damaged PDF to rebuild cross-references or tag PDF/A archival metadata"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">Document Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional archival title"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Author</label>
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Optional author"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={pdfA}
          onChange={(e) => setPdfA(e.target.checked)}
          className="h-4 w-4 accent-indigo-600"
        />
        Rebuild uncompressed streams & stamp PDF/A archival metadata
      </label>

      <button
        onClick={handleRepair}
        disabled={!files[0] || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wrench className="h-4 w-4" />}
        Repair & Export PDF
      </button>
    </div>
  );
}

export function PdfOcrTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [lang, setLang] = useState("eng");
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const runOcr = async () => {
    if (!files[0]) return;
    setBusy(true);
    setText("");
    setProgress(0);
    setStatus("Initializing Tesseract WASM engine...");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(lang, 1, {
        logger: (m) => {
          if (m.status) setStatus(m.status);
          if (typeof m.progress === "number") setProgress(Math.round(m.progress * 100));
        },
      });

      const file = files[0];
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        const buf = await file.arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        const pages = Math.min(doc.getPageCount(), 10);
        const out: string[] = [];
        for (let p = 1; p <= pages; p++) {
          setStatus(`Rendering & OCR page ${p} of ${pages}...`);
          const { canvas } = await renderPdfPageToCanvas(buf, p, 2);
          const result = await worker.recognize(canvas);
          out.push(`--- Page ${p} ---\n${result.data.text}`);
        }
        setText(out.join("\n\n"));
      } else {
        const result = await worker.recognize(file);
        setText(result.data.text);
      }

      await worker.terminate();
      setStatus("OCR Complete");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "OCR failed (check language data availability)");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Client-Side OCR Note:</strong> Tesseract WASM runs 100% inside your browser on images or up to 10 PDF pages at a time. The first run downloads the selected language traineddata (~4 MB) which is then cached locally.
        </span>
      </div>

      <ToolFileDropper
        accept=".pdf,image/*"
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-ocr"
        label="Drop a scanned PDF or Image (PNG/JPEG/WebP) to extract text"
      />

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="eng">English (eng)</option>
          <option value="hin">Hindi (hin)</option>
          <option value="spa">Spanish (spa)</option>
          <option value="fra">French (fra)</option>
          <option value="deu">German (deu)</option>
        </select>

        <button
          onClick={runOcr}
          disabled={!files[0] || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
          {busy ? `OCR ${progress}%` : "Run Local OCR"}
        </button>
      </div>

      {status && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-500">
            <span>{status}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {text && (
        <div className="space-y-2">
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(text);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Text"}
            </button>
            <button
              onClick={() => downloadText(text, "ocr-extracted.txt")}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download .txt
            </button>
          </div>
          <textarea
            readOnly
            rows={10}
            value={text}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      )}
    </div>
  );
}
