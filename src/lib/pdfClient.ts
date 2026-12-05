"use client";

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

export async function getPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

export interface PdfPageTextLine {
  text: string;
  items: { str: string; x: number; y: number }[];
}

export async function renderPdfPageToCanvas(
  pdfData: ArrayBuffer,
  pageNumber: number,
  scale = 1.5
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: pdfData.slice(0) });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  await page.render({ canvasContext: ctx, viewport }).promise;
  await pdf.destroy();
  return { canvas, width: canvas.width, height: canvas.height };
}

export async function renderAllPdfThumbnails(
  pdfData: ArrayBuffer,
  scale = 0.45,
  maxPages = 60
): Promise<{ pageNumber: number; dataUrl: string; width: number; height: number }[]> {
  const pdfjs = await getPdfJs();
  const pdf = await pdfjs.getDocument({ data: pdfData.slice(0) }).promise;
  const count = Math.min(pdf.numPages, maxPages);
  const thumbs: { pageNumber: number; dataUrl: string; width: number; height: number }[] = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport }).promise;
      thumbs.push({
        pageNumber: i,
        dataUrl: canvas.toDataURL("image/jpeg", 0.78),
        width: viewport.width,
        height: viewport.height,
      });
    }
  }
  await pdf.destroy();
  return thumbs;
}

export async function extractPdfTextByPage(
  pdfData: ArrayBuffer
): Promise<{ pageNumber: number; lines: string[]; rawText: string }[]> {
  const pdfjs = await getPdfJs();
  const pdf = await pdfjs.getDocument({ data: pdfData.slice(0) }).promise;
  const pages: { pageNumber: number; lines: string[]; rawText: string }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Group text items by vertical Y coordinate bucket
    const buckets = new Map<number, { x: number; str: string }[]>();
    for (const item of content.items as any[]) {
      if (!item.str) continue;
      const y = Math.round((item.transform?.[5] ?? 0) / 4) * 4;
      const x = item.transform?.[4] ?? 0;
      const list = buckets.get(y) ?? [];
      list.push({ x, str: item.str });
      buckets.set(y, list);
    }

    const sortedYs = Array.from(buckets.keys()).sort((a, b) => b - a);
    const lines = sortedYs.map((y) => {
      const row = (buckets.get(y) ?? []).sort((a, b) => a.x - b.x);
      return row.map((r) => r.str).join(" ").replace(/\s+/g, " ").trim();
    }).filter(Boolean);

    pages.push({
      pageNumber: i,
      lines,
      rawText: lines.join("\n"),
    });
  }

  await pdf.destroy();
  return pages;
}
