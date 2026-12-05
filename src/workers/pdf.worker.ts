/// <reference lib="webworker" />
import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
} from "pdf-lib";

export type PdfWorkerRequest =
  | { id: string; action: "merge"; buffers: ArrayBuffer[] }
  | {
      id: string;
      action: "split";
      buffer: ArrayBuffer;
      mode: "all" | "ranges" | "everyN";
      ranges?: string;
      everyN?: number;
    }
  | {
      id: string;
      action: "organize";
      buffer: ArrayBuffer;
      pages: { index: number; rotation: number }[];
    }
  | {
      id: string;
      action: "watermark";
      buffer: ArrayBuffer;
      watermarkText?: string;
      watermarkOpacity?: number;
      pageNumbers?: boolean;
      headerText?: string;
      footerText?: string;
      cropMarginPt?: number;
    }
  | {
      id: string;
      action: "imagesToPdf";
      images: { buffer: ArrayBuffer; type: string; name: string }[];
      pageSize: "fit" | "a4" | "letter";
      margin: number;
    }
  | {
      id: string;
      action: "repairAndPdfA";
      buffer: ArrayBuffer;
      title?: string;
      author?: string;
      pdfA?: boolean;
      stripMetadata?: boolean;
    };

function parseRanges(input: string, maxPages: number): number[][] {
  const groups: number[][] = [];
  const parts = input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes("-")) {
      const [aStr, bStr] = part.split("-").map((s) => s.trim());
      const start = Math.max(1, parseInt(aStr, 10) || 1);
      const end = Math.min(maxPages, parseInt(bStr, 10) || maxPages);
      const pages: number[] = [];
      for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
        pages.push(i - 1);
      }
      if (pages.length > 0) groups.push(pages);
    } else {
      const p = parseInt(part, 10);
      if (p >= 1 && p <= maxPages) {
        groups.push([p - 1]);
      }
    }
  }
  return groups;
}

self.onmessage = async (event: MessageEvent<PdfWorkerRequest>) => {
  const req = event.data;
  try {
    if (req.action === "merge") {
      const out = await PDFDocument.create();
      for (const buf of req.buffers) {
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        const copied = await out.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      self.postMessage({ id: req.id, ok: true, results: [{ name: "merged.pdf", buffer }] }, [buffer]);
      return;
    }

    if (req.action === "split") {
      const src = await PDFDocument.load(req.buffer, { ignoreEncryption: true });
      const total = src.getPageCount();
      let groups: number[][] = [];

      if (req.mode === "all") {
        groups = Array.from({ length: total }, (_, i) => [i]);
      } else if (req.mode === "everyN") {
        const n = Math.max(1, req.everyN || 1);
        for (let i = 0; i < total; i += n) {
          const chunk: number[] = [];
          for (let j = i; j < Math.min(total, i + n); j++) chunk.push(j);
          groups.push(chunk);
        }
      } else {
        groups = parseRanges(req.ranges || "1", total);
      }

      if (groups.length === 0) {
        throw new Error("No valid page ranges selected.");
      }

      const results: { name: string; buffer: ArrayBuffer }[] = [];
      const transfer: ArrayBuffer[] = [];

      for (let g = 0; g < groups.length; g++) {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, groups[g]);
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
        results.push({ name: `split-part-${g + 1}.pdf`, buffer });
        transfer.push(buffer);
      }

      self.postMessage({ id: req.id, ok: true, results }, transfer);
      return;
    }

    if (req.action === "organize") {
      const src = await PDFDocument.load(req.buffer, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const indices = req.pages.map((p) => p.index);
      const copied = await out.copyPages(src, indices);
      copied.forEach((page, i) => {
        const rot = req.pages[i].rotation;
        if (rot) {
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + rot) % 360));
        }
        out.addPage(page);
      });
      const bytes = await out.save();
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      self.postMessage({ id: req.id, ok: true, results: [{ name: "organized.pdf", buffer }] }, [buffer]);
      return;
    }

    if (req.action === "watermark") {
      const doc = await PDFDocument.load(req.buffer, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const regularFont = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();

        if (req.cropMarginPt && req.cropMarginPt > 0) {
          const m = Math.min(req.cropMarginPt, Math.min(width, height) / 3);
          page.setCropBox(m, m, width - m * 2, height - m * 2);
        }

        if (req.watermarkText?.trim()) {
          const text = req.watermarkText.trim();
          const fontSize = Math.max(24, Math.min(64, width / 10));
          const textWidth = font.widthOfTextAtSize(text, fontSize);
          page.drawText(text, {
            x: (width - textWidth * 0.7) / 2,
            y: height / 2,
            size: fontSize,
            font,
            color: rgb(0.39, 0.4, 0.95),
            opacity: req.watermarkOpacity ?? 0.22,
            rotate: degrees(35),
          });
        }

        if (req.headerText?.trim()) {
          page.drawText(req.headerText.trim(), {
            x: 36,
            y: height - 28,
            size: 10,
            font: regularFont,
            color: rgb(0.35, 0.38, 0.45),
          });
        }

        if (req.footerText?.trim()) {
          page.drawText(req.footerText.trim(), {
            x: 36,
            y: 20,
            size: 10,
            font: regularFont,
            color: rgb(0.35, 0.38, 0.45),
          });
        }

        if (req.pageNumbers) {
          const label = `Page ${idx + 1} of ${total}`;
          const tw = regularFont.widthOfTextAtSize(label, 10);
          page.drawText(label, {
            x: width - tw - 36,
            y: 20,
            size: 10,
            font: regularFont,
            color: rgb(0.35, 0.38, 0.45),
          });
        }
      });

      const bytes = await doc.save();
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      self.postMessage({ id: req.id, ok: true, results: [{ name: "stamped.pdf", buffer }] }, [buffer]);
      return;
    }

    if (req.action === "imagesToPdf") {
      const doc = await PDFDocument.create();
      for (const img of req.images) {
        const lower = img.name.toLowerCase();
        const isPng = img.type === "image/png" || lower.endsWith(".png");
        const embedded = isPng
          ? await doc.embedPng(img.buffer)
          : await doc.embedJpg(img.buffer);

        const dims = embedded.scale(1);
        let pageWidth = dims.width + req.margin * 2;
        let pageHeight = dims.height + req.margin * 2;
        if (req.pageSize === "a4") {
          pageWidth = 595.28;
          pageHeight = 841.89;
        } else if (req.pageSize === "letter") {
          pageWidth = 612;
          pageHeight = 792;
        }

        const page = doc.addPage([pageWidth, pageHeight]);
        const availW = pageWidth - req.margin * 2;
        const availH = pageHeight - req.margin * 2;
        const scale = Math.min(availW / dims.width, availH / dims.height, 1);
        const drawW = dims.width * scale;
        const drawH = dims.height * scale;

        page.drawImage(embedded, {
          x: (pageWidth - drawW) / 2,
          y: (pageHeight - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }
      const bytes = await doc.save();
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      self.postMessage({ id: req.id, ok: true, results: [{ name: "images-bundle.pdf", buffer }] }, [buffer]);
      return;
    }

    if (req.action === "repairAndPdfA") {
      const src = await PDFDocument.load(req.buffer, {
        ignoreEncryption: true,
        updateMetadata: false,
      });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach((p) => out.addPage(p));

      if (req.stripMetadata) {
        out.setTitle("");
        out.setAuthor("");
        out.setSubject("");
        out.setKeywords([]);
        out.setCreator("Zenvault Local");
        out.setProducer("Zenvault");
      } else {
        if (req.title) out.setTitle(req.title);
        if (req.author) out.setAuthor(req.author);
        out.setProducer("Zenvault PDF/A Rebuilder");
        out.setCreator("Zenvault");
        if (req.pdfA) {
          out.setSubject("Archived PDF/A-1b compatible structure (Zenvault)");
          out.setKeywords(["PDF/A", "Archival", "Zenvault"]);
        }
      }

      const bytes = await out.save({ useObjectStreams: false });
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      self.postMessage({ id: req.id, ok: true, results: [{ name: req.pdfA ? "archived-pdfa.pdf" : "repaired.pdf", buffer }] }, [buffer]);
      return;
    }
  } catch (err) {
    self.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : "PDF worker error",
    });
  }
};
