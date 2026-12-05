"use client";

import React, { useMemo, useState } from "react";
import { marked } from "marked";
import { Check, Copy, Download, Sparkles } from "lucide-react";
import { downloadText } from "@/lib/utils";

export function MarkdownEditorTool() {
  const [md, setMd] = useState(
    `# Welcome to Zenvault Markdown Studio\n\nEverything you write stays **100% local** in your browser.\n\n- Live GitHub-Flavored Markdown preview\n- Instant HTML & Markdown export\n- Zero cloud sync or telemetry\n\n\`\`\`ts\nconst privacy = "non-negotiable";\n\`\`\`\n`
  );

  const html = useMemo(() => marked.parse(md, { async: false }) as string, [md]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <button
          onClick={() => downloadText(md, "document.md", "text/markdown")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-zinc-800"
        >
          <Download className="h-3.5 w-3.5" />
          Export .md
        </button>
        <button
          onClick={() =>
            downloadText(
              `<!doctype html><html><body style="font-family:system-ui;max-width:760px;margin:40px auto;line-height:1.6">${html}</body></html>`,
              "document.html",
              "text/html"
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Export HTML
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <textarea
          rows={16}
          value={md}
          onChange={(e) => setMd(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div
          className="prose prose-sm max-w-none overflow-auto rounded-xl border border-slate-200 bg-white p-5 dark:prose-invert dark:border-zinc-800 dark:bg-zinc-950"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}

export function TextCleanerTool() {
  const [text, setText] = useState("  hello   world \nhello   world\n  Zenvault Private Toolkit  \nalpha\nbeta");
  const [findStr, setFindStr] = useState("");
  const [replaceStr, setReplaceStr] = useState("");

  const transform = (fn: (s: string) => string) => setText((prev) => fn(prev));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Trim & Collapse Spaces", fn: (s: string) => s.split("\n").map((l) => l.trim().replace(/\s+/g, " ")).join("\n") },
          { label: "Deduplicate Lines", fn: (s: string) => Array.from(new Set(s.split("\n"))).join("\n") },
          { label: "Sort A → Z", fn: (s: string) => s.split("\n").sort((a, b) => a.localeCompare(b)).join("\n") },
          { label: "Remove Empty Lines", fn: (s: string) => s.split("\n").filter((l) => l.trim()).join("\n") },
          { label: "UPPERCASE", fn: (s: string) => s.toUpperCase() },
          { label: "lowercase", fn: (s: string) => s.toLowerCase() },
          {
            label: "Title Case",
            fn: (s: string) => s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
          },
          {
            label: "slug-case",
            fn: (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-"),
          },
        ].map((btn) => (
          <button
            key={btn.label}
            onClick={() => transform(btn.fn)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <Sparkles className="h-3 w-3 text-indigo-500" />
            {btn.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={findStr}
          onChange={(e) => setFindStr(e.target.value)}
          placeholder="Find..."
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <input
          value={replaceStr}
          onChange={(e) => setReplaceStr(e.target.value)}
          placeholder="Replace with..."
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <button
          onClick={() => findStr && setText((t) => t.split(findStr).join(replaceStr))}
          className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          Replace All
        </button>
      </div>

      <textarea
        rows={10}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />
    </div>
  );
}

export function WordCounterTool() {
  const [text, setText] = useState(
    "Zenvault is a privacy-first browser toolkit. Because everything runs locally on your device, your PDFs, images, and documents never touch a remote server."
  );

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    const readingMin = Math.max(1, Math.ceil(words.length / 220));
    const freq = new Map<string, number>();
    words.forEach((w) => {
      const clean = w.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (clean.length >= 3) freq.set(clean, (freq.get(clean) ?? 0) + 1);
    });
    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      words: words.length,
      chars: text.length,
      charsNoSpace: text.replace(/\s/g, "").length,
      sentences,
      paragraphs,
      readingMin,
      topKeywords,
    };
  }, [text]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        {[
          { label: "Words", val: stats.words },
          { label: "Characters", val: stats.chars },
          { label: "No Spaces", val: stats.charsNoSpace },
          { label: "Sentences", val: stats.sentences },
          { label: "Paragraphs", val: stats.paragraphs },
          { label: "Read Time", val: `${stats.readingMin} min` },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{m.val}</div>
            <div className="text-[11px] text-slate-500">{m.label}</div>
          </div>
        ))}
      </div>

      <textarea
        rows={9}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste text to analyze..."
        className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
      />

      {stats.topKeywords.length > 0 && (
        <div className="rounded-xl border border-slate-200 p-3.5 dark:border-zinc-800">
          <div className="mb-2 text-xs font-semibold">Top SEO Keywords (3+ chars)</div>
          <div className="flex flex-wrap gap-2">
            {stats.topKeywords.map(([word, count]) => (
              <span
                key={word}
                className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300"
              >
                {word} ({count})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function TextExtractorTool() {
  const [text, setText] = useState(
    "Reach us at hello@zenvault.app or admin@vault.org. Visit https://zenvault.app/privacy #privacy #localfirst Call +1 (415) 555-0192 or ping 192.168.1.1."
  );
  const [kind, setKind] = useState<"emails" | "urls" | "hashtags" | "phones" | "ips">("emails");
  const [copied, setCopied] = useState(false);

  const matches = useMemo(() => {
    const patterns: Record<typeof kind, RegExp> = {
      emails: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      urls: /https?:\/\/[^\s"'<>]+/g,
      hashtags: /#[a-zA-Z0-9_]+/g,
      phones: /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g,
      ips: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    };
    return Array.from(new Set(text.match(patterns[kind]) ?? []));
  }, [text, kind]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["emails", "urls", "hashtags", "phones", "ips"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize ${
              kind === k ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Extracted ({matches.length})</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(matches.join("\n"));
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 dark:border-zinc-800"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              Copy All
            </button>
          </div>
          <textarea
            readOnly
            rows={8}
            value={matches.join("\n")}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      </div>
    </div>
  );
}
