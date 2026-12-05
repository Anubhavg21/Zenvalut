"use client";

import React, { useState } from "react";
import JSZip from "jszip";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import mammoth from "mammoth";
import { marked } from "marked";
import Papa from "papaparse";
import { Download, FileSpreadsheet, FileText, Loader2, Presentation } from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { extractPdfTextByPage, renderAllPdfThumbnails, renderPdfPageToCanvas } from "@/lib/pdfClient";
import { runPdfWorker } from "@/lib/workerClient";
import { downloadBlob } from "@/lib/utils";

export function PdfToImagesTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [scale, setScale] = useState(2);
  const [busy, setBusy] = useState(false);
  const [previews, setPreviews] = useState<{ name: string; url: string; blob: Blob }[]>([]);

  const handleConvert = async () => {
    if (!files[0]) return;
    setBusy(true);
    setPreviews([]);
    try {
      const buf = await files[0].arrayBuffer();
      const thumbs = await renderAllPdfThumbnails(buf, 0.25, 100);
      const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
      const out: { name: string; url: string; blob: Blob }[] = [];

      for (let i = 1; i <= thumbs.length; i++) {
        const { canvas } = await renderPdfPageToCanvas(buf, i, scale);
        const blob = await new Promise<Blob>((res) =>
          canvas.toBlob((b) => res(b!), format, 0.92)
        );
        out.push({
          name: `page-${String(i).padStart(3, "0")}.${ext}`,
          url: URL.createObjectURL(blob),
          blob,
        });
      }
      setPreviews(out);
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (previews.length === 1) {
      downloadBlob(previews[0].blob, previews[0].name);
      return;
    }
    const zip = new JSZip();
    previews.forEach((p) => zip.file(p.name, p.blob));
    downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-pdf-images.zip");
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".pdf,application/pdf"
        files={files}
        onFilesChange={setFiles}
        toolSlug="pdf-to-images"
        label="Drop a PDF to export pages as high-resolution images"
      />

      <div className="flex flex-wrap gap-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Format
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as typeof format)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="image/png">PNG (Lossless)</option>
            <option value="image/jpeg">JPEG (Compact)</option>
            <option value="image/webp">WebP (Modern)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Resolution Scale
          </label>
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value={1}>1x (72 DPI)</option>
            <option value={1.5}>1.5x (108 DPI)</option>
            <option value={2}>2x (144 DPI Crisp)</option>
            <option value={3}>3x (216 DPI Print)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleConvert}
          disabled={!files[0] || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {busy ? "Rendering Pages..." : "Render PDF Pages"}
        </button>

        {previews.length > 0 && (
          <button
            onClick={downloadZip}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            Download {previews.length > 1 ? `All ${previews.length} (ZIP)` : "Image"}
          </button>
        )}
      </div>

      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {previews.map((p, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 p-2 dark:border-zinc-800"
            >
              <img src={p.url} alt={p.name} className="aspect-[3/4] w-full rounded-lg object-contain bg-slate-100 dark:bg-zinc-950" />
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span className="truncate font-medium">{p.name}</span>
                <button
                  onClick={() => downloadBlob(p.blob, p.name)}
                  className="text-indigo-500 hover:underline"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ImagesToPdfTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);

  const normalizeImageToPngOrJpg = async (file: File): Promise<{ buffer: ArrayBuffer; type: string; name: string }> => {
    const lower = file.name.toLowerCase();
    if (file.type === "image/png" || file.type === "image/jpeg" || lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
      return { buffer: await file.arrayBuffer(), type: file.type, name: file.name };
    }
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/png"));
    return { buffer: await blob.arrayBuffer(), type: "image/png", name: file.name + ".png" };
  };

  const handleBuild = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const prepared = await Promise.all(files.map(normalizeImageToPngOrJpg));
      const transfer = prepared.map((p) => p.buffer);
      const res = await runPdfWorker(
        { action: "imagesToPdf", images: prepared, pageSize, margin },
        transfer
      );
      downloadBlob(new Blob([res[0].buffer], { type: "application/pdf" }), "zenvault-images.pdf");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="images-to-pdf"
        label="Drop PNG, JPEG, or WebP images to combine into a PDF"
      />

      <div className="flex flex-wrap gap-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Page Size
          </label>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value as typeof pageSize)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="a4">A4 (Portrait)</option>
            <option value="letter">US Letter</option>
            <option value="fit">Fit to Image Dimensions</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Margin: {margin}pt
          </label>
          <input
            type="range"
            min={0}
            max={72}
            step={6}
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
            className="mt-2.5 accent-indigo-600"
          />
        </div>
      </div>

      <button
        onClick={handleBuild}
        disabled={files.length === 0 || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? "Building PDF..." : "Create & Download PDF"}
      </button>
    </div>
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function buildPptxFromPages(
  pages: { pageNumber: number; lines: string[] }[]
): Promise<Blob> {
  const zip = new JSZip();

  const slideRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`;

  const contentTypesSlides = pages
    .map(
      (p) =>
        `<Override PartName="/ppt/slides/slide${p.pageNumber}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join("\n");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  ${contentTypesSlides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const presRels = pages
    .map(
      (p) =>
        `<Relationship Id="rId${p.pageNumber + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${p.pageNumber}.xml"/>`
    )
    .join("\n");

  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels}
</Relationships>`
  );

  const sldIds = pages
    .map((p) => `<p:sldId id="${255 + p.pageNumber}" r:id="rId${p.pageNumber + 1}"/>`)
    .join("\n");

  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIds}</p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  zip.file(
    "ppt/slideMasters/slideMaster1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );

  zip.file(
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
  );

  zip.file(
    "ppt/slideLayouts/slideLayout1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`
  );

  for (const p of pages) {
    const paragraphs = (p.lines.length ? p.lines : [`Page ${p.pageNumber}`])
      .slice(0, 28)
      .map(
        (line) =>
          `<a:p><a:r><a:rPr lang="en-US" sz="1400"/><a:t>${escapeXml(line)}</a:t></a:r></a:p>`
      )
      .join("");

    zip.file(
      `ppt/slides/slide${p.pageNumber}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Content"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="8229600" cy="5943600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
        <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${paragraphs}</p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`
    );
    zip.file(`ppt/slides/_rels/slide${p.pageNumber}.xml.rels`, slideRelsXml);
  }

  return zip.generateAsync({ type: "blob" });
}

export function PdfToOfficeTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [target, setTarget] = useState<"docx" | "csv" | "pptx">("docx");
  const [busy, setBusy] = useState(false);
  const [previewText, setPreviewText] = useState("");

  const handleConvert = async () => {
    if (!files[0]) return;
    setBusy(true);
    try {
      const buf = await files[0].arrayBuffer();
      const pages = await extractPdfTextByPage(buf);
      setPreviewText(pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.rawText}`).join("\n\n"));

      const base = files[0].name.replace(/\.pdf$/i, "");

      if (target === "docx") {
        const children: Paragraph[] = [];
        pages.forEach((p, idx) => {
          children.push(
            new Paragraph({
              text: `Page ${p.pageNumber}`,
              heading: HeadingLevel.HEADING_2,
              pageBreakBefore: idx > 0,
            })
          );
          p.lines.forEach((line) => {
            children.push(new Paragraph({ children: [new TextRun(line)] }));
          });
        });
        const doc = new Document({ sections: [{ children }] });
        const blob = await Packer.toBlob(doc);
        downloadBlob(blob, `${base}.docx`);
      } else if (target === "csv") {
        const rows = pages.flatMap((p) =>
          p.lines.map((line) => [
            p.pageNumber,
            ...line.split(/\s{2,}|\t|\|/).map((cell) => cell.trim()),
          ])
        );
        const csv = Papa.unparse(rows);
        downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${base}-tables.csv`);
      } else {
        const pptxBlob = await buildPptxFromPages(pages);
        downloadBlob(pptxBlob, `${base}.pptx`);
      }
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
        toolSlug="pdf-to-office"
        label="Drop a PDF to convert into Word (.docx), Excel (.csv), or PowerPoint (.pptx)"
        hint="Runs 100% locally via PDF.js layout extraction + OpenXML generation."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { id: "docx", title: "Word (.docx)", icon: FileText, desc: "Structured paragraphs & page breaks" },
          { id: "csv", title: "Excel / CSV (.csv)", icon: FileSpreadsheet, desc: "Column-aware tabular extraction" },
          { id: "pptx", title: "PowerPoint (.pptx)", icon: Presentation, desc: "1 editable slide per PDF page" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTarget(item.id as typeof target)}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                target === item.id
                  ? "border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40"
                  : "border-slate-200 dark:border-zinc-800"
              }`}
            >
              <Icon className="mt-0.5 h-5 w-5 text-indigo-500" />
              <div>
                <div className="text-sm font-semibold">{item.title}</div>
                <div className="text-xs text-slate-500 dark:text-zinc-400">{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={handleConvert}
        disabled={!files[0] || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? "Extracting & Building..." : `Convert to ${target.toUpperCase()}`}
      </button>

      {previewText && (
        <textarea
          readOnly
          value={previewText}
          rows={8}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      )}
    </div>
  );
}

export function OfficeToPdfTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [manualText, setManualText] = useState("");
  const [busy, setBusy] = useState(false);

  const handleConvert = async () => {
    setBusy(true);
    try {
      let textContent = manualText;
      let title = "Zenvault Document";

      if (files[0]) {
        const f = files[0];
        title = f.name;
        const lower = f.name.toLowerCase();
        if (lower.endsWith(".docx")) {
          const buf = await f.arrayBuffer();
          const res = await mammoth.extractRawText({ arrayBuffer: buf });
          textContent = res.value;
        } else if (lower.endsWith(".md")) {
          const raw = await f.text();
          const html = await marked.parse(raw);
          textContent = html.replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n");
        } else if (lower.endsWith(".html") || lower.endsWith(".htm")) {
          const raw = await f.text();
          textContent = raw.replace(/<[^>]+>/g, " ");
        } else {
          textContent = await f.text();
        }
      }

      if (!textContent.trim()) return;

      const doc = await PDFDocument.create();
      doc.setTitle(title);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fontSize = 11;
      const lineHeight = 16;
      const margin = 50;
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const maxWidth = pageWidth - margin * 2;

      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      const rawLines = textContent.split(/\r?\n/);
      for (const rawLine of rawLines) {
        const words = rawLine.split(/\s+/);
        let current = "";

        for (const word of words) {
          const candidate = current ? `${current} ${word}` : word;
          if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
            if (y < margin + lineHeight) {
              page = doc.addPage([pageWidth, pageHeight]);
              y = pageHeight - margin;
            }
            page.drawText(current.replace(/[^\x20-\x7E]/g, " "), {
              x: margin,
              y,
              size: fontSize,
              font,
              color: rgb(0.1, 0.12, 0.16),
            });
            y -= lineHeight;
            current = word;
          } else {
            current = candidate;
          }
        }

        if (y < margin + lineHeight) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        if (current) {
          page.drawText(current.replace(/[^\x20-\x7E]/g, " "), {
            x: margin,
            y,
            size: fontSize,
            font,
            color: rgb(0.1, 0.12, 0.16),
          });
        }
        y -= lineHeight;
      }

      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        `${title.replace(/\.[^.]+$/, "")}.pdf`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".docx,.txt,.md,.csv,.html"
        files={files}
        onFilesChange={setFiles}
        toolSlug="office-to-pdf"
        label="Drop DOCX, CSV, Markdown, HTML, or TXT to convert to PDF"
      />

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
          Or paste document text directly
        </label>
        <textarea
          rows={6}
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder="Paste text, Markdown, or CSV content..."
          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>

      <button
        onClick={handleConvert}
        disabled={(!files[0] && !manualText.trim()) || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-45"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {busy ? "Generating PDF..." : "Convert & Download PDF"}
      </button>
    </div>
  );
}
