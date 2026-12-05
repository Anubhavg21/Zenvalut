"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import exifr from "exifr";
import {
  Download,
  FlipHorizontal,
  Loader2,
  RotateCw,
  Sliders,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { runImageWorker } from "@/lib/workerClient";
import { downloadBlob, formatBytes } from "@/lib/utils";

export function ImageEditorTool() {
  const [files, setFiles] = useState<File[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [overlayText, setOverlayText] = useState("");
  const [textColor, setTextColor] = useState("#ffffff");
  const [cropPreset, setCropPreset] = useState<"none" | "1:1" | "16:9" | "4:3">("none");

  useEffect(() => {
    if (!files[0] || !canvasRef.current) return;
    let active = true;
    createImageBitmap(files[0]).then((bmp) => {
      if (!active || !canvasRef.current) {
        bmp.close();
        return;
      }
      const canvas = canvasRef.current;
      const isSwapped = rotation % 180 !== 0;
      let srcW = bmp.width;
      let srcH = bmp.height;
      let sx = 0;
      let sy = 0;

      if (cropPreset !== "none") {
        const [rw, rh] = cropPreset.split(":").map(Number);
        const targetRatio = rw / rh;
        const currRatio = bmp.width / bmp.height;
        if (currRatio > targetRatio) {
          srcW = Math.round(bmp.height * targetRatio);
          sx = Math.round((bmp.width - srcW) / 2);
        } else {
          srcH = Math.round(bmp.width / targetRatio);
          sy = Math.round((bmp.height - srcH) / 2);
        }
      }

      canvas.width = isSwapped ? srcH : srcW;
      canvas.height = isSwapped ? srcW : srcH;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) blur(${blur}px) grayscale(${grayscale}%)`;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, 1);
      ctx.drawImage(bmp, sx, sy, srcW, srcH, -srcW / 2, -srcH / 2, srcW, srcH);
      ctx.restore();

      if (overlayText.trim()) {
        ctx.save();
        const fSize = Math.max(20, Math.round(canvas.width / 18));
        ctx.font = `700 ${fSize}px system-ui, sans-serif`;
        ctx.fillStyle = textColor;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 10;
        ctx.fillText(overlayText, canvas.width / 2, canvas.height - fSize);
        ctx.restore();
      }
      bmp.close();
    });
    return () => {
      active = false;
    };
  }, [files, brightness, contrast, saturate, blur, grayscale, rotation, flipH, overlayText, textColor, cropPreset]);

  const exportImage = (mime: "image/png" | "image/jpeg" | "image/webp") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = mime.split("/")[1];
    canvas.toBlob((b) => b && downloadBlob(b, `zenvault-edited.${ext}`), mime, 0.92);
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-editor"
        label="Drop a photo to crop, rotate, color-grade, and annotate"
      />

      {files[0] && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 p-4 lg:col-span-4 dark:border-zinc-800">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate 90°
              </button>
              <button
                onClick={() => setFlipH((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                Flip H
              </button>
              <select
                value={cropPreset}
                onChange={(e) => setCropPreset(e.target.value as typeof cropPreset)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="none">Original Crop</option>
                <option value="1:1">1:1 Square</option>
                <option value="16:9">16:9 Wide</option>
                <option value="4:3">4:3 Classic</option>
              </select>
            </div>

            {[
              { label: "Brightness", val: brightness, set: setBrightness, min: 30, max: 200 },
              { label: "Contrast", val: contrast, set: setContrast, min: 30, max: 200 },
              { label: "Saturation", val: saturate, set: setSaturate, min: 0, max: 200 },
              { label: "Grayscale", val: grayscale, set: setGrayscale, min: 0, max: 100 },
              { label: "Blur (px)", val: blur, set: setBlur, min: 0, max: 20 },
            ].map((s) => (
              <div key={s.label}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{s.label}</span>
                  <span className="text-slate-400">{s.val}</span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            ))}

            <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-zinc-800">
              <label className="block text-xs font-semibold">Caption / Annotation Overlay</label>
              <div className="flex gap-2">
                <input
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="Optional text overlay..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                />
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={() => exportImage("image/png")}
                className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Export PNG
              </button>
              <button
                onClick={() => exportImage("image/webp")}
                className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Export WebP
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4 lg:col-span-8 dark:border-zinc-800 dark:bg-zinc-950">
            <canvas ref={canvasRef} className="max-h-[65vh] max-w-full rounded-lg shadow-lg" />
          </div>
        </div>
      )}
    </div>
  );
}

export function ImageCompressTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(0.78);
  const [targetMime, setTargetMime] = useState<"image/webp" | "image/jpeg">("image/webp");
  const [sliderPos, setSliderPos] = useState(50);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<
    {
      name: string;
      origUrl: string;
      compUrl: string;
      origSize: number;
      compSize: number;
      blob: Blob;
    }[]
  >([]);

  const compressAll = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const out: typeof results = [];
      const ext = targetMime === "image/webp" ? "webp" : "jpg";
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const res = await runImageWorker(
          {
            buffer: buf,
            mime: f.type || "image/png",
            targetMime,
            quality,
          },
          [buf]
        );
        const compBlob = new Blob([res.buffer], { type: res.mime });
        out.push({
          name: f.name.replace(/\.[^.]+$/, "") + `.${ext}`,
          origUrl: URL.createObjectURL(f),
          compUrl: URL.createObjectURL(compBlob),
          origSize: f.size,
          compSize: compBlob.size,
          blob: compBlob,
        });
      }
      setResults(out);
    } finally {
      setBusy(false);
    }
  };

  const downloadAll = async () => {
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].name);
      return;
    }
    const zip = new JSZip();
    results.forEach((r) => zip.file(r.name, r.blob));
    downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-compressed-images.zip");
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-compress"
        label="Drop images to compress in OffscreenCanvas Worker (Batch supported)"
      />

      <div className="flex flex-wrap items-center gap-5">
        <div className="w-60">
          <div className="flex justify-between text-xs font-semibold">
            <span>Quality</span>
            <span>{Math.round(quality * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.02}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <select
          value={targetMime}
          onChange={(e) => setTargetMime(e.target.value as typeof targetMime)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="image/webp">WebP (Smallest)</option>
          <option value="image/jpeg">JPEG (Universal)</option>
        </select>

        <button
          onClick={compressAll}
          disabled={files.length === 0 || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sliders className="h-4 w-4" />}
          Compress {files.length > 0 ? `(${files.length})` : ""}
        </button>
      </div>

      {results.length > 0 && (
        <div className="space-y-4">
          {/* Interactive split comparison for first image */}
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold">
                Live Comparison ({results[0].name}):{" "}
                <span className="text-slate-400">{formatBytes(results[0].origSize)}</span> →{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatBytes(results[0].compSize)} (
                  {Math.round((1 - results[0].compSize / results[0].origSize) * 100)}% saved)
                </span>
              </div>
              <button
                onClick={downloadAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                {results.length > 1 ? `Download All ${results.length} (ZIP)` : "Download"}
              </button>
            </div>

            <div className="relative mx-auto max-w-xl overflow-hidden rounded-xl border border-slate-200 dark:border-zinc-800">
              <img src={results[0].compUrl} alt="Compressed" className="block w-full" />
              <div
                style={{ width: `${sliderPos}%` }}
                className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white shadow-lg"
              >
                <img
                  src={results[0].origUrl}
                  alt="Original"
                  className="block h-full max-w-none"
                  style={{ width: "100%" }}
                />
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="mt-2 w-full accent-indigo-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function ImageConvertTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [targetMime, setTargetMime] = useState<"image/png" | "image/jpeg" | "image/webp" | "image/avif">("image/webp");
  const [busy, setBusy] = useState(false);

  const convertAll = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const ext = targetMime.split("/")[1];
      const zip = new JSZip();
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const res = await runImageWorker(
          { buffer: buf, mime: f.type || "image/png", targetMime, quality: 0.9 },
          [buf]
        );
        const outName = f.name.replace(/\.[^.]+$/, "") + `.${ext}`;
        if (files.length === 1) {
          downloadBlob(new Blob([res.buffer], { type: res.mime }), outName);
          return;
        }
        zip.file(outName, res.buffer);
      }
      downloadBlob(await zip.generateAsync({ type: "blob" }), `zenvault-converted-${ext}.zip`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-convert"
        label="Drop PNG, JPEG, WebP, AVIF, BMP, or SVG images to convert"
      />
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={targetMime}
          onChange={(e) => setTargetMime(e.target.value as typeof targetMime)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="image/webp">WebP</option>
          <option value="image/png">PNG</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/avif">AVIF (Modern)</option>
        </select>
        <button
          onClick={convertAll}
          disabled={files.length === 0 || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Convert & Download
        </button>
      </div>
    </div>
  );
}

export function ImageResizeTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<"scale" | "exact">("scale");
  const [scale, setScale] = useState(2);
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(800);
  const [busy, setBusy] = useState(false);

  const runBatch = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const res = await runImageWorker(
          {
            buffer: buf,
            mime: f.type || "image/png",
            targetMime: f.type === "image/jpeg" ? "image/jpeg" : "image/png",
            quality: 0.94,
            scale: mode === "scale" ? scale : undefined,
            width: mode === "exact" ? width : undefined,
            height: mode === "exact" ? height : undefined,
          },
          [buf]
        );
        const outName = f.name.replace(/\.[^.]+$/, "") + `-${res.width}x${res.height}.png`;
        if (files.length === 1) {
          downloadBlob(new Blob([res.buffer], { type: res.mime }), outName);
          return;
        }
        zip.file(outName, res.buffer);
      }
      downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-resized-images.zip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-resize"
        label="Drop images to batch resize or upscale (2x–4x)"
      />
      <div className="flex flex-wrap items-center gap-4">
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="scale">Scale Multiplier / Upscale</option>
          <option value="exact">Exact Dimensions (px)</option>
        </select>

        {mode === "scale" ? (
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value={0.25}>0.25x (25%)</option>
            <option value={0.5}>0.5x (50%)</option>
            <option value={1.5}>1.5x Upscale</option>
            <option value={2}>2x High-Quality Upscale</option>
            <option value={3}>3x Upscale</option>
            <option value={4}>4x Upscale</option>
          </select>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={width}
              onChange={(e) => setWidth(Math.max(1, Number(e.target.value)))}
              className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
            <span className="text-xs text-slate-400">×</span>
            <input
              type="number"
              value={height}
              onChange={(e) => setHeight(Math.max(1, Number(e.target.value)))}
              className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
        )}

        <button
          onClick={runBatch}
          disabled={files.length === 0 || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Process & Download
        </button>
      </div>
    </div>
  );
}

export function ImageBgRemoveTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [tolerance, setTolerance] = useState(38);
  const [sampleColor, setSampleColor] = useState<[number, number, number]>([255, 255, 255]);
  const [previewUrl, setPreviewUrl] = useState("");
  const outCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!files[0]) return;
    let active = true;
    createImageBitmap(files[0]).then((bmp) => {
      if (!active || !outCanvasRef.current) {
        bmp.close();
        return;
      }
      const canvas = outCanvasRef.current;
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(bmp, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;

      // Auto-sample top-left corner pixel as background key if untouched
      const [tr, tg, tb] = sampleColor;
      const maxDist = tolerance * 2.2;

      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.sqrt(
          (d[i] - tr) ** 2 + (d[i + 1] - tg) ** 2 + (d[i + 2] - tb) ** 2
        );
        if (dist < maxDist) {
          const alphaScale = Math.max(0, (dist - maxDist * 0.65) / (maxDist * 0.35));
          d[i + 3] = dist < maxDist * 0.65 ? 0 : Math.round(d[i + 3] * alphaScale);
        }
      }
      ctx.putImageData(imgData, 0, 0);
      setPreviewUrl(canvas.toDataURL("image/png"));
      bmp.close();
    });
    return () => {
      active = false;
    };
  }, [files, tolerance, sampleColor]);

  const autoSampleCorner = async () => {
    if (!files[0]) return;
    const bmp = await createImageBitmap(files[0]);
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, 1, 1, 0, 0, 1, 1);
    const px = ctx.getImageData(0, 0, 1, 1).data;
    setSampleColor([px[0], px[1], px[2]]);
    bmp.close();
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          if (next[0]) {
            createImageBitmap(next[0]).then((bmp) => {
              const c = document.createElement("canvas");
              c.width = 1;
              c.height = 1;
              c.getContext("2d")!.drawImage(bmp, 0, 0, 1, 1, 0, 0, 1, 1);
              const px = c.getContext("2d")!.getImageData(0, 0, 1, 1).data;
              setSampleColor([px[0], px[1], px[2]]);
              bmp.close();
            });
          }
        }}
        toolSlug="image-bg-remove"
        label="Drop a product photo, logo, or portrait to remove solid/studio backgrounds"
      />

      {files[0] && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-56">
              <div className="flex justify-between text-xs font-semibold">
                <span>Edge Tolerance</span>
                <span>{tolerance}</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <button
              onClick={autoSampleCorner}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium dark:border-zinc-800"
            >
              Auto-Sample Corner Color
            </button>
            <button
              onClick={() =>
                outCanvasRef.current?.toBlob(
                  (b) => b && downloadBlob(b, "zenvault-transparent.png"),
                  "image/png"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download Transparent PNG
            </button>
          </div>

          <div
            className="flex justify-center rounded-2xl border border-slate-200 p-6 dark:border-zinc-800"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)",
              backgroundSize: "20px 20px",
              backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
            }}
          >
            <canvas ref={outCanvasRef} className="hidden" />
            {previewUrl && (
              <img src={previewUrl} alt="Transparent cutout" className="max-h-[55vh] rounded-lg" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ImageExifTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [exifData, setExifData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!files[0]) {
      setExifData(null);
      return;
    }
    exifr
      .parse(files[0])
      .then((res) => setExifData(res || {}))
      .catch(() => setExifData({}));
  }, [files]);

  const stripExif = async () => {
    if (!files[0]) return;
    const bmp = await createImageBitmap(files[0]);
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0);
    bmp.close();
    const mime = files[0].type === "image/png" ? "image/png" : "image/jpeg";
    canvas.toBlob(
      (b) => b && downloadBlob(b, files[0].name.replace(/\.[^.]+$/, "") + "-clean.jpg"),
      mime,
      0.95
    );
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-exif"
        label="Drop a photo to inspect camera/GPS EXIF metadata and strip it cleanly"
      />
      {exifData && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">
              {Object.keys(exifData).length > 0
                ? `Found ${Object.keys(exifData).length} EXIF Tags`
                : "No EXIF metadata detected"}
            </h3>
            <button
              onClick={stripExif}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Strip Metadata & Download Clean Copy
            </button>
          </div>
          {Object.keys(exifData).length > 0 && (
            <pre className="max-h-80 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
              {JSON.stringify(exifData, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

export function ScreenshotMockupTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [padding, setPadding] = useState(56);
  const [radius, setRadius] = useState(16);
  const [gradient, setGradient] = useState("linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)");
  const [chrome, setChrome] = useState<"macos" | "none">("macos");
  const [imgUrl, setImgUrl] = useState("");

  useEffect(() => {
    if (!files[0]) {
      setImgUrl("");
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const exportMockup = async () => {
    if (!files[0]) return;
    const bmp = await createImageBitmap(files[0]);
    const headerH = chrome === "macos" ? 36 : 0;
    const w = bmp.width + padding * 2;
    const h = bmp.height + padding * 2 + headerH;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (gradient.includes("#ec4899")) {
      grad.addColorStop(0, "#ec4899");
      grad.addColorStop(1, "#8b5cf6");
    } else if (gradient.includes("#10b981")) {
      grad.addColorStop(0, "#10b981");
      grad.addColorStop(1, "#0ea5e9");
    } else {
      grad.addColorStop(0, "#6366f1");
      grad.addColorStop(1, "#06b6d4");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.42)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.beginPath();
    ctx.roundRect(padding, padding, bmp.width, bmp.height + headerH, radius);
    ctx.fillStyle = "#18181b";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padding, padding, bmp.width, bmp.height + headerH, radius);
    ctx.clip();
    if (chrome === "macos") {
      ctx.fillStyle = "#1e1e24";
      ctx.fillRect(padding, padding, bmp.width, headerH);
      ["#ef4444", "#f59e0b", "#22c55e"].forEach((c, idx) => {
        ctx.beginPath();
        ctx.arc(padding + 18 + idx * 18, padding + 18, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      });
    }
    ctx.drawImage(bmp, padding, padding + headerH);
    ctx.restore();
    bmp.close();

    canvas.toBlob((b) => b && downloadBlob(b, "zenvault-mockup.png"), "image/png");
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        files={files}
        onFilesChange={setFiles}
        toolSlug="screenshot-mockup"
        label="Drop any screenshot to wrap in a clean macOS frame & gradient backdrop"
      />

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex gap-2">
          {[
            "linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)",
            "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",
            "linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)",
          ].map((g, idx) => (
            <button
              key={idx}
              onClick={() => setGradient(g)}
              style={{ background: g }}
              className={`h-8 w-8 rounded-full ring-2 transition ${
                gradient === g ? "ring-indigo-500 scale-110" : "ring-transparent"
              }`}
            />
          ))}
        </div>
        <label className="text-xs font-medium">
          Padding ({padding}px)
          <input
            type="range"
            min={16}
            max={120}
            value={padding}
            onChange={(e) => setPadding(Number(e.target.value))}
            className="ml-2 accent-indigo-600"
          />
        </label>
        <label className="text-xs font-medium">
          Radius ({radius}px)
          <input
            type="range"
            min={0}
            max={32}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="ml-2 accent-indigo-600"
          />
        </label>
        <select
          value={chrome}
          onChange={(e) => setChrome(e.target.value as "macos" | "none")}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="macos">macOS Window Bar</option>
          <option value="none">Clean Frame Only</option>
        </select>
        <button
          onClick={exportMockup}
          disabled={!files[0]}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
        >
          <Download className="h-3.5 w-3.5" />
          Export PNG
        </button>
      </div>

      {imgUrl && (
        <div
          style={{ background: gradient, padding: `${Math.min(48, padding)}px` }}
          className="flex justify-center overflow-hidden rounded-2xl"
        >
          <div
            style={{ borderRadius: `${radius}px` }}
            className="overflow-hidden bg-zinc-900 shadow-2xl"
          >
            {chrome === "macos" && (
              <div className="flex items-center gap-1.5 bg-zinc-800/95 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </div>
            )}
            <img src={imgUrl} alt="Mockup preview" className="block max-h-[55vh] max-w-full" />
          </div>
        </div>
      )}
    </div>
  );
}

export function ImageWatermarkTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("© Zenvault");
  const [opacity, setOpacity] = useState(0.35);
  const [tiled, setTiled] = useState(false);

  const processBatch = async () => {
    if (files.length === 0) return;
    const zip = new JSZip();

    for (const f of files) {
      const bmp = await createImageBitmap(f);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(bmp, 0, 0);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 4;
      const fontSize = Math.max(18, Math.round(bmp.width / 22));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;

      if (tiled) {
        ctx.rotate(-0.45);
        for (let y = -bmp.height; y < bmp.height * 2; y += fontSize * 5) {
          for (let x = -bmp.width; x < bmp.width * 2; x += fontSize * 10) {
            ctx.fillText(text, x, y);
          }
        }
      } else {
        ctx.textAlign = "right";
        ctx.fillText(text, bmp.width - 28, bmp.height - 28);
      }
      ctx.restore();
      bmp.close();

      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/png"));
      const outName = f.name.replace(/\.[^.]+$/, "") + "-watermarked.png";
      if (files.length === 1) {
        downloadBlob(blob, outName);
        return;
      }
      zip.file(outName, blob);
    }

    downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-watermarked.zip");
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="image-watermark"
        label="Drop images to stamp corner or tiled watermarks (Batch supported)"
      />
      <div className="flex flex-wrap items-center gap-4">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        <label className="text-xs font-medium">
          Opacity ({Math.round(opacity * 100)}%)
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="ml-2 accent-indigo-600"
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={tiled}
            onChange={(e) => setTiled(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          Tiled Diagonal Pattern
        </label>
        <button
          onClick={processBatch}
          disabled={files.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
        >
          <Download className="h-3.5 w-3.5" />
          Watermark & Download
        </button>
      </div>
    </div>
  );
}
