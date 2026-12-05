"use client";

import React, { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  Check,
  Copy,
  Download,
  FileArchive,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { runCryptoWorker, runPdfWorker } from "@/lib/workerClient";
import { downloadBlob, downloadText, formatBytes } from "@/lib/utils";

const WORDS = [
  "amber", "anchor", "aurora", "beacon", "cedar", "cipher", "cloud", "cobalt", "comet", "coral",
  "delta", "ember", "falcon", "fjord", "forest", "glacier", "granite", "harbor", "horizon", "indigo",
  "jade", "kestrel", "lantern", "meadow", "nebula", "nimbus", "obsidian", "onyx", "orchid", "pebble",
  "prism", "quartz", "raven", "river", "saffron", "shield", "silver", "solstice", "summit", "timber",
  "topaz", "tundra", "umbra", "valley", "velvet", "vertex", "willow", "zenith",
];

export function PasswordGeneratorTool() {
  const [mode, setMode] = useState<"password" | "passphrase">("password");
  const [length, setLength] = useState(20);
  const [wordCount, setWordCount] = useState(5);
  const [symbols, setSymbols] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = () => {
    if (mode === "passphrase") {
      const rand = crypto.getRandomValues(new Uint32Array(wordCount));
      setOutput(Array.from(rand, (r) => WORDS[r % WORDS.length]).join("-"));
      return;
    }
    let charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (numbers) charset += "0123456789";
    if (symbols) charset += "!@#$%^&*()-_=+[]{}?";
    const rand = crypto.getRandomValues(new Uint32Array(length));
    setOutput(Array.from(rand, (r) => charset[r % charset.length]).join(""));
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, length, wordCount, symbols, numbers]);

  const entropyBits = useMemo(() => {
    if (mode === "passphrase") return Math.round(wordCount * Math.log2(WORDS.length));
    const pool = 52 + (numbers ? 10 : 0) + (symbols ? 19 : 0);
    return Math.round(length * Math.log2(pool));
  }, [mode, length, wordCount, numbers, symbols]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setMode("password")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${
            mode === "password" ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
          }`}
        >
          Random Password
        </button>
        <button
          onClick={() => setMode("passphrase")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${
            mode === "passphrase" ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
          }`}
        >
          Memorable Passphrase
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
        <code className="break-all font-mono text-base font-bold text-slate-900 dark:text-zinc-50">
          {output}
        </code>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={generate}
            className="rounded-xl border border-slate-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs">
        {mode === "password" ? (
          <>
            <label className="font-semibold">
              Length ({length})
              <input
                type="range"
                min={8}
                max={64}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="ml-2 accent-indigo-600"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} />
              Numbers
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} />
              Symbols
            </label>
          </>
        ) : (
          <label className="font-semibold">
            Words ({wordCount})
            <input
              type="range"
              min={3}
              max={10}
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              className="ml-2 accent-indigo-600"
            />
          </label>
        )}

        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
          <KeyRound className="h-3.5 w-3.5" />
          ~{entropyBits} bits entropy
        </span>
      </div>
    </div>
  );
}

export function FileHasherTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [hashes, setHashes] = useState<Record<string, string> | null>(null);
  const [expected, setExpected] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!files[0]) {
      setHashes(null);
      return;
    }
    setBusy(true);
    files[0]
      .arrayBuffer()
      .then((buf) =>
        runCryptoWorker(
          { buffer: buf, algorithms: ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] },
          [buf]
        )
      )
      .then(setHashes)
      .finally(() => setBusy(false));
  }, [files]);

  const matchAlg = useMemo(() => {
    if (!hashes || !expected.trim()) return null;
    const clean = expected.trim().toLowerCase();
    return Object.entries(hashes).find(([, val]) => val.toLowerCase() === clean)?.[0] ?? "MISMATCH";
  }, [hashes, expected]);

  return (
    <div className="space-y-4">
      <ToolFileDropper
        files={files}
        onFilesChange={setFiles}
        toolSlug="file-hasher"
        label="Drop any file to compute SHA-1 / SHA-256 / SHA-384 / SHA-512 in a Web Worker"
      />

      {busy && <p className="text-xs text-indigo-500">Hashing in Web Worker...</p>}

      {hashes && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="Paste expected checksum to verify integrity..."
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            {matchAlg && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  matchAlg === "MISMATCH"
                    ? "bg-rose-500/15 text-rose-600"
                    : "bg-emerald-500/15 text-emerald-600"
                }`}
              >
                {matchAlg === "MISMATCH" ? "Checksum Mismatch" : `Verified (${matchAlg})`}
              </span>
            )}
          </div>

          {Object.entries(hashes).map(([alg, val]) => (
            <div
              key={alg}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="text-[11px] font-bold text-indigo-500">{alg}</div>
              <div className="break-all font-mono text-xs">{val}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MetadataCleanerTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const scrubAll = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const f of files) {
        let outBlob: Blob;
        if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
          const buf = await f.arrayBuffer();
          const res = await runPdfWorker(
            { action: "repairAndPdfA", buffer: buf, stripMetadata: true },
            [buf]
          );
          outBlob = new Blob([res[0].buffer], { type: "application/pdf" });
        } else {
          const bmp = await createImageBitmap(f);
          const c = document.createElement("canvas");
          c.width = bmp.width;
          c.height = bmp.height;
          c.getContext("2d")!.drawImage(bmp, 0, 0);
          bmp.close();
          const mime = f.type === "image/png" ? "image/png" : "image/jpeg";
          outBlob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), mime, 0.95));
        }

        const outName = f.name.replace(/(\.[^.]+)$/, "-scrubbed$1");
        if (files.length === 1) {
          downloadBlob(outBlob, outName);
          return;
        }
        zip.file(outName, outBlob);
      }
      downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-scrubbed-files.zip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDropper
        accept="image/*,.pdf,application/pdf"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="metadata-cleaner"
        label="Drop images or PDFs to strip GPS, camera, author, and creator metadata"
      />
      <button
        onClick={scrubAll}
        disabled={files.length === 0 || busy}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-45"
      >
        <ShieldCheck className="h-4 w-4" />
        Scrub All Metadata & Download
      </button>
    </div>
  );
}

export function TextRedactorTool() {
  const [text, setText] = useState(
    "User Jane Doe (jane@example.com, +1-415-555-0199) paid with card 4532-8910-2219-4401 from IP 10.0.4.22."
  );
  const [maskEmails, setMaskEmails] = useState(true);
  const [maskPhones, setMaskPhones] = useState(true);
  const [maskCards, setMaskCards] = useState(true);
  const [maskIps, setMaskIps] = useState(true);
  const [customWord, setCustomWord] = useState("Jane Doe");

  const redacted = useMemo(() => {
    let out = text;
    if (maskEmails) out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]");
    if (maskPhones) out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g, "[REDACTED_PHONE]");
    if (maskCards) out = out.replace(/\b(?:\d[ -]*?){13,16}\b/g, "[REDACTED_CARD]");
    if (maskIps) out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[REDACTED_IP]");
    if (customWord.trim()) out = out.split(customWord.trim()).join("[REDACTED]");
    return out;
  }, [text, maskEmails, maskPhones, maskCards, maskIps, customWord]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={maskEmails} onChange={(e) => setMaskEmails(e.target.checked)} />
          Emails
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={maskPhones} onChange={(e) => setMaskPhones(e.target.checked)} />
          Phones
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={maskCards} onChange={(e) => setMaskCards(e.target.checked)} />
          Credit Cards
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={maskIps} onChange={(e) => setMaskIps(e.target.checked)} />
          IP Addresses
        </label>
        <input
          value={customWord}
          onChange={(e) => setCustomWord(e.target.value)}
          placeholder="Custom secret/name..."
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <textarea
          readOnly
          rows={8}
          value={redacted}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>
    </div>
  );
}

export function InvoiceGeneratorTool() {
  const [docType, setDocType] = useState<"INVOICE" | "QUOTE" | "RECEIPT">("INVOICE");
  const [fromName, setFromName] = useState("Zenvault Studio LLC");
  const [toName, setToName] = useState("Acme Corporation");
  const [invNum, setInvNum] = useState("INV-2026-001");
  const [taxRate, setTaxRate] = useState(10);
  const [currency, setCurrency] = useState("$");
  const [items, setItems] = useState([
    { desc: "Product Design & Architecture", qty: 1, price: 1800 },
    { desc: "Client-Side WASM Engineering", qty: 10, price: 140 },
  ]);

  const subtotal = items.reduce((sum, it) => sum + it.qty * it.price, 0);
  const tax = (subtotal * taxRate) / 100;
  const total = subtotal + tax;

  const exportPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 841.89]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    page.drawRectangle({ x: 0, y: 740, width: 595.28, height: 102, color: rgb(0.31, 0.27, 0.9) });
    page.drawText(docType, { x: 44, y: 790, size: 24, font: bold, color: rgb(1, 1, 1) });
    page.drawText(`#${invNum}`, { x: 44, y: 766, size: 11, font: reg, color: rgb(0.88, 0.9, 1) });
    page.drawText(fromName, { x: 350, y: 790, size: 13, font: bold, color: rgb(1, 1, 1) });
    page.drawText(`Date: ${new Date().toLocaleDateString()}`, {
      x: 350,
      y: 768,
      size: 10,
      font: reg,
      color: rgb(0.88, 0.9, 1),
    });

    page.drawText("BILL TO:", { x: 44, y: 695, size: 10, font: bold, color: rgb(0.4, 0.45, 0.55) });
    page.drawText(toName, { x: 44, y: 678, size: 14, font: bold, color: rgb(0.1, 0.12, 0.18) });

    let y = 620;
    page.drawText("Description", { x: 44, y, size: 10, font: bold });
    page.drawText("Qty", { x: 350, y, size: 10, font: bold });
    page.drawText("Unit", { x: 420, y, size: 10, font: bold });
    page.drawText("Total", { x: 495, y, size: 10, font: bold });
    y -= 10;
    page.drawLine({ start: { x: 44, y }, end: { x: 550, y }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
    y -= 20;

    for (const it of items) {
      page.drawText(it.desc.slice(0, 48), { x: 44, y, size: 10, font: reg });
      page.drawText(String(it.qty), { x: 350, y, size: 10, font: reg });
      page.drawText(`${currency}${it.price.toFixed(2)}`, { x: 420, y, size: 10, font: reg });
      page.drawText(`${currency}${(it.qty * it.price).toFixed(2)}`, { x: 495, y, size: 10, font: bold });
      y -= 22;
    }

    y -= 20;
    page.drawText(`Subtotal: ${currency}${subtotal.toFixed(2)}`, { x: 400, y, size: 11, font: reg });
    y -= 18;
    page.drawText(`Tax (${taxRate}%): ${currency}${tax.toFixed(2)}`, { x: 400, y, size: 11, font: reg });
    y -= 24;
    page.drawText(`TOTAL: ${currency}${total.toFixed(2)}`, {
      x: 400,
      y,
      size: 14,
      font: bold,
      color: rgb(0.31, 0.27, 0.9),
    });

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `${invNum}.pdf`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <select
          value={docType}
          onChange={(e) => setDocType(e.target.value as typeof docType)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="INVOICE">Invoice</option>
          <option value="QUOTE">Quote</option>
          <option value="RECEIPT">Receipt</option>
        </select>
        <input
          value={invNum}
          onChange={(e) => setInvNum(e.target.value)}
          placeholder="Document #"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <input
          value={fromName}
          onChange={(e) => setFromName(e.target.value)}
          placeholder="From"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <input
          value={toName}
          onChange={(e) => setToName(e.target.value)}
          placeholder="Bill To"
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>

      <div className="space-y-2">
        {items.map((it, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2">
            <input
              value={it.desc}
              onChange={(e) =>
                setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))
              }
              className="col-span-6 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="number"
              value={it.qty}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x))
                )
              }
              className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            <input
              type="number"
              value={it.price}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x))
                )
              }
              className="col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
            <button
              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
              className="col-span-1 flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          onClick={() => setItems((prev) => [...prev, { desc: "New Line Item", qty: 1, price: 100 }])}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Line Item
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex gap-3 text-xs">
          <label>
            Currency
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="ml-2 w-12 rounded-lg border px-2 py-1 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </label>
          <label>
            Tax %
            <input
              type="number"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              className="ml-2 w-16 rounded-lg border px-2 py-1 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right text-xs">
            <div className="text-slate-500">
              Subtotal {currency}{subtotal.toFixed(2)} • Tax {currency}{tax.toFixed(2)}
            </div>
            <div className="text-base font-bold text-indigo-600 dark:text-indigo-400">
              Total: {currency}{total.toFixed(2)}
            </div>
          </div>
          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}

export function BusinessCalculatorsTool() {
  const [cost, setCost] = useState(60);
  const [price, setPrice] = useState(100);
  const [taxPct, setTaxPct] = useState(18);
  const [loanAmt, setLoanAmt] = useState(50000);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanMonths, setLoanMonths] = useState(36);

  const margin = price > 0 ? ((price - cost) / price) * 100 : 0;
  const markup = cost > 0 ? ((price - cost) / cost) * 100 : 0;
  const taxAdded = price * (1 + taxPct / 100);
  const r = loanRate / 12 / 100;
  const emi =
    r > 0
      ? (loanAmt * r * Math.pow(1 + r, loanMonths)) / (Math.pow(1 + r, loanMonths) - 1)
      : loanAmt / Math.max(1, loanMonths);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">Margin, Markup & Tax (GST/VAT)</h3>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <label>
            Cost
            <input
              type="number"
              value={cost}
              onChange={(e) => setCost(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
          <label>
            Selling Price
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
          <label>
            Tax %
            <input
              type="number"
              value={taxPct}
              onChange={(e) => setTaxPct(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-zinc-950">
          <div>
            <div className="font-bold text-indigo-600">{margin.toFixed(1)}%</div>
            <div className="text-slate-400">Profit Margin</div>
          </div>
          <div>
            <div className="font-bold text-emerald-600">{markup.toFixed(1)}%</div>
            <div className="text-slate-400">Markup</div>
          </div>
          <div>
            <div className="font-bold">{taxAdded.toFixed(2)}</div>
            <div className="text-slate-400">Incl. Tax</div>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">Loan / EMI Calculator</h3>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <label>
            Principal
            <input
              type="number"
              value={loanAmt}
              onChange={(e) => setLoanAmt(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
          <label>
            Annual %
            <input
              type="number"
              step={0.1}
              value={loanRate}
              onChange={(e) => setLoanRate(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
          <label>
            Months
            <input
              type="number"
              value={loanMonths}
              onChange={(e) => setLoanMonths(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-zinc-950">
          <div className="text-lg font-bold text-indigo-600">{emi.toFixed(2)} / month</div>
          <div className="text-xs text-slate-400">
            Total Payable: {(emi * loanMonths).toFixed(2)} (Interest:{" "}
            {(emi * loanMonths - loanAmt).toFixed(2)})
          </div>
        </div>
      </div>
    </div>
  );
}

export function QrGeneratorTool() {
  const [content, setContent] = useState("https://zenvault.app");
  const [fg, setFg] = useState("#0f172a");
  const [bg, setBg] = useState("#ffffff");
  const [pngUrl, setPngUrl] = useState("");
  const [svgStr, setSvgStr] = useState("");

  useEffect(() => {
    if (!content.trim()) return;
    QRCode.toDataURL(content, {
      width: 320,
      margin: 2,
      color: { dark: fg, light: bg },
    }).then(setPngUrl);
    QRCode.toString(content, {
      type: "svg",
      margin: 2,
      color: { dark: fg, light: bg },
    }).then(setSvgStr);
  }, [content, fg, bg]);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
      <div className="space-y-4 md:col-span-7">
        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="URL, Wi-Fi (WIFI:T:WPA;S:MyNet;P:Pass;;), or vCard..."
          className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setContent("WIFI:T:WPA;S:ZenvaultGuest;P:SuperSecret123;;")}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
          >
            Wi-Fi Preset
          </button>
          <button
            onClick={() =>
              setContent("BEGIN:VCARD\nVERSION:3.0\nFN:Alex Rivera\nEMAIL:alex@zenvault.app\nEND:VCARD")
            }
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
          >
            vCard Preset
          </button>
        </div>
        <div className="flex gap-4 text-xs font-semibold">
          <label className="flex items-center gap-2">
            Foreground
            <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-8 w-10" />
          </label>
          <label className="flex items-center gap-2">
            Background
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-10" />
          </label>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 md:col-span-5 dark:border-zinc-800 dark:bg-zinc-950">
        {pngUrl && <img src={pngUrl} alt="QR Code" className="h-48 w-48 rounded-xl shadow-md" />}
        <div className="flex gap-2">
          <a
            href={pngUrl}
            download="zenvault-qr.png"
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </a>
          <button
            onClick={() => downloadText(svgStr, "zenvault-qr.svg", "image/svg+xml")}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900"
          >
            <Download className="h-3.5 w-3.5" />
            SVG
          </button>
        </div>
      </div>
    </div>
  );
}

export function ZipToolsStudio() {
  const [files, setFiles] = useState<File[]>([]);
  const [entries, setEntries] = useState<{ name: string; size: number; dir: boolean; obj: JSZip.JSZipObject }[]>([]);

  useEffect(() => {
    if (files.length === 1 && files[0].name.toLowerCase().endsWith(".zip")) {
      JSZip.loadAsync(files[0]).then((zip) => {
        const list: typeof entries = [];
        zip.forEach((relPath, obj) => {
          list.push({
            name: relPath,
            size: (obj as any)._data?.uncompressedSize ?? 0,
            dir: obj.dir,
            obj,
          });
        });
        setEntries(list);
      });
    } else {
      setEntries([]);
    }
  }, [files]);

  const createZip = async () => {
    if (files.length === 0) return;
    const zip = new JSZip();
    for (const f of files) zip.file(f.name, f);
    downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-archive.zip");
  };

  return (
    <div className="space-y-4">
      <ToolFileDropper
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="zip-tools"
        label="Drop a .zip file to inspect & extract, or drop multiple files to archive into a ZIP"
      />

      {files.length > 0 && entries.length === 0 && (
        <button
          onClick={createZip}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <FileArchive className="h-4 w-4" />
          Bundle {files.length} File(s) into ZIP
        </button>
      )}

      {entries.length > 0 && (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
          {entries.map((entry) => (
            <div key={entry.name} className="flex items-center justify-between px-4 py-2 text-xs">
              <span className="font-mono">{entry.name}</span>
              {!entry.dir && (
                <button
                  onClick={async () => {
                    const blob = await entry.obj.async("blob");
                    downloadBlob(blob, entry.name.split("/").pop() || "file");
                  }}
                  className="text-indigo-500 hover:underline"
                >
                  Extract ({formatBytes(entry.size)})
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FileInspectorTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [hexDump, setHexDump] = useState("");
  const [magic, setMagic] = useState("");

  useEffect(() => {
    if (!files[0]) {
      setHexDump("");
      setMagic("");
      return;
    }
    files[0]
      .slice(0, 512)
      .arrayBuffer()
      .then((buf) => {
        const bytes = new Uint8Array(buf);
        const sig = Array.from(bytes.slice(0, 4), (b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
        setMagic(sig);
        const lines: string[] = [];
        for (let i = 0; i < bytes.length; i += 16) {
          const slice = bytes.slice(i, i + 16);
          const hex = Array.from(slice, (b) => b.toString(16).padStart(2, "0")).join(" ");
          const ascii = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
          lines.push(`${i.toString(16).padStart(4, "0")}  ${hex.padEnd(47, " ")}  |${ascii}|`);
        }
        setHexDump(lines.join("\n"));
      });
  }, [files]);

  return (
    <div className="space-y-4">
      <ToolFileDropper
        files={files}
        onFilesChange={setFiles}
        toolSlug="file-inspector"
        label="Drop any file to inspect magic bytes, MIME signature & first 512 bytes hex dump"
      />
      {files[0] && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3 text-xs sm:grid-cols-4 dark:border-zinc-800">
            <div><span className="text-slate-400">Name:</span> <strong>{files[0].name}</strong></div>
            <div><span className="text-slate-400">Size:</span> <strong>{formatBytes(files[0].size)}</strong></div>
            <div><span className="text-slate-400">MIME:</span> <strong>{files[0].type || "unknown"}</strong></div>
            <div><span className="text-slate-400">Magic Hex:</span> <strong className="font-mono">{magic}</strong></div>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-950">
            {hexDump}
          </pre>
        </div>
      )}
    </div>
  );
}

const UNIT_GROUPS: Record<string, { units: Record<string, number> }> = {
  Length: { units: { Meter: 1, Kilometer: 1000, Centimeter: 0.01, Mile: 1609.344, Foot: 0.3048, Inch: 0.0254 } },
  Weight: { units: { Kilogram: 1, Gram: 0.001, Pound: 0.453592, Ounce: 0.0283495, Tonne: 1000 } },
  Data: { units: { Byte: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 } },
  Speed: { units: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 0.514444 } },
};

export function UnitConverterTool() {
  const [group, setGroup] = useState("Length");
  const [value, setValue] = useState(1);
  const [fromUnit, setFromUnit] = useState("Kilometer");
  const [toUnit, setToUnit] = useState("Mile");

  const units = UNIT_GROUPS[group].units;
  const unitKeys = Object.keys(units);
  const converted = (value * (units[fromUnit] ?? 1)) / (units[toUnit] ?? 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(UNIT_GROUPS).map((g) => (
          <button
            key={g}
            onClick={() => {
              setGroup(g);
              const keys = Object.keys(UNIT_GROUPS[g].units);
              setFromUnit(keys[0]);
              setToUnit(keys[1] || keys[0]);
            }}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              group === g ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <input
          type="number"
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        <select
          value={fromUnit}
          onChange={(e) => setFromUnit(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          {unitKeys.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
        <select
          value={toUnit}
          onChange={(e) => setToUnit(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
        >
          {unitKeys.map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 text-center text-xl font-bold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300">
        {value} {fromUnit} = {Number.isFinite(converted) ? converted.toPrecision(7) : "0"} {toUnit}
      </div>
    </div>
  );
}

export function ScientificCalculatorTool() {
  const [expr, setExpr] = useState("sin(pi / 4) * sqrt(2) + 2^8");
  const [intVal, setIntVal] = useState(255);

  const evalResult = useMemo(() => {
    try {
      const sanitized = expr
        .replace(/\^/g, "**")
        .replace(/\bpi\b/gi, "Math.PI")
        .replace(/\be\b/g, "Math.E")
        .replace(/\b(sin|cos|tan|sqrt|abs|log|log10|round|floor|ceil)\b/g, "Math.$1");
      if (/[^0-9+\-*/().,%\sA-Za-z_]/.test(sanitized)) return "Invalid expression";
      const fn = new Function(`"use strict"; return (${sanitized});`);
      const out = fn();
      return typeof out === "number" && Number.isFinite(out) ? String(out) : "NaN";
    } catch {
      return "Syntax error";
    }
  }, [expr]);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">Scientific Expression Evaluator</h3>
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="rounded-xl bg-slate-50 p-4 font-mono text-lg font-bold text-indigo-600 dark:bg-zinc-950 dark:text-indigo-400">
          = {evalResult}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["sin(", "cos(", "sqrt(", "log10(", "pi", "^2"].map((tok) => (
            <button
              key={tok}
              onClick={() => setExpr((e) => e + tok)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 font-mono text-xs dark:border-zinc-800"
            >
              {tok}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">Programmer Base Converter</h3>
        <input
          type="number"
          value={intVal}
          onChange={(e) => setIntVal(Math.trunc(Number(e.target.value) || 0))}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="space-y-1.5 font-mono text-xs">
          <div><strong>HEX:</strong> 0x{(intVal >>> 0).toString(16).toUpperCase()}</div>
          <div><strong>BIN:</strong> 0b{(intVal >>> 0).toString(2)}</div>
          <div><strong>OCT:</strong> 0o{(intVal >>> 0).toString(8)}</div>
        </div>
      </div>
    </div>
  );
}
