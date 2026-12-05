"use client";

import React, { useEffect, useMemo, useState } from "react";
import { diffLines } from "diff";
import yaml from "js-yaml";
import { Check, Copy, RefreshCw, ShieldCheck } from "lucide-react";

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function RegexTesterTool() {
  const [pattern, setPattern] = useState("(?<user>[a-zA-Z0-9._%+-]+)@(?<domain>[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})");
  const [flags, setFlags] = useState("gm");
  const [sample, setSample] = useState(
    "Contact support@zenvault.app or security@example.org for zero-upload verification."
  );

  const result = useMemo(() => {
    try {
      const re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g");
      const matches = Array.from(sample.matchAll(re)).map((m) => ({
        match: m[0],
        index: m.index ?? 0,
        groups: m.groups ?? null,
      }));
      return { ok: true as const, matches };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid regex" };
    }
  }, [pattern, flags, sample]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <span className="text-slate-400">/</span>
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="flex-1 bg-transparent px-1 outline-none"
          />
          <span className="text-slate-400">/</span>
        </div>
        <input
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
          placeholder="flags"
          className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>

      <textarea
        rows={6}
        value={sample}
        onChange={(e) => setSample(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />

      {!result.ok ? (
        <p className="text-xs text-rose-500">{result.error}</p>
      ) : (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {result.matches.length} Match{result.matches.length === 1 ? "" : "es"} Found
          </div>
          <div className="space-y-2">
            {result.matches.map((m, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div>
                  <span className="text-indigo-500 font-semibold">Match #{idx + 1}</span> (index{" "}
                  {m.index}): <span className="font-bold">{m.match}</span>
                </div>
                {m.groups && (
                  <div className="mt-1 text-slate-500">
                    Groups: {JSON.stringify(m.groups)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DiffCheckerTool() {
  const [left, setLeft] = useState("const privacy = 'upload';\nconst speed = 'slow';\nconst offline = false;");
  const [right, setRight] = useState("const privacy = 'zero-upload';\nconst speed = 'instant';\nconst offline = true;");

  const diff = useMemo(() => diffLines(left, right), [left, right]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">Original Text</label>
          <textarea
            rows={8}
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Modified Text</label>
          <textarea
            rows={8}
            value={right}
            onChange={(e) => setRight(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
        {diff.map((part, idx) => (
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
    </div>
  );
}

function decodeBase64Url(str: string): string {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(str.length + ((4 - (str.length % 4)) % 4), "=");
  return decodeURIComponent(escape(atob(b64)));
}

export function JwtDecoderTool() {
  const [token, setToken] = useState(
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlplbnZhdWx0IFVzZXIiLCJpYXQiOjE3MzAwMDAwMDAsImV4cCI6MTk5OTk5OTk5OX0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
  );
  const [secret, setSecret] = useState("");
  const [sigValid, setSigValid] = useState<boolean | null>(null);

  const decoded = useMemo(() => {
    try {
      const [h, p, s] = token.trim().split(".");
      if (!h || !p) return null;
      return {
        header: JSON.parse(decodeBase64Url(h)),
        payload: JSON.parse(decodeBase64Url(p)),
        signature: s || "",
      };
    } catch {
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (!secret || !decoded) {
      setSigValid(null);
      return;
    }
    const [h, p, s] = token.trim().split(".");
    const alg = decoded.header?.alg === "HS512" ? "SHA-512" : decoded.header?.alg === "HS384" ? "SHA-384" : "SHA-256";
    crypto.subtle
      .importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: alg }, false, ["sign"])
      .then((key) => crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${h}.${p}`)))
      .then((sig) => {
        const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");
        setSigValid(b64 === s);
      })
      .catch(() => setSigValid(false));
  }, [token, secret, decoded]);

  return (
    <div className="space-y-4">
      <textarea
        rows={3}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Paste JWT token..."
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />

      {decoded ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <div className="mb-1 text-xs font-semibold text-rose-500">HEADER</div>
            <pre className="font-mono text-xs">{JSON.stringify(decoded.header, null, 2)}</pre>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <div className="mb-1 text-xs font-semibold text-indigo-500">PAYLOAD</div>
            <pre className="font-mono text-xs">{JSON.stringify(decoded.payload, null, 2)}</pre>
          </div>
        </div>
      ) : (
        <p className="text-xs text-rose-500">Invalid JWT structure.</p>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
        <ShieldCheck className="h-4 w-4 text-indigo-500" />
        <input
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="Optional: Enter HMAC secret to verify signature locally..."
          className="flex-1 bg-transparent text-xs outline-none"
        />
        {sigValid !== null && (
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              sigValid ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"
            }`}
          >
            {sigValid ? "Signature Verified" : "Invalid Signature"}
          </span>
        )}
      </div>
    </div>
  );
}

export function EncodingTools() {
  const [mode, setMode] = useState<"base64" | "url" | "html">("base64");
  const [direction, setDirection] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("Zenvault — 100% client-side!");

  const output = useMemo(() => {
    try {
      if (mode === "base64") {
        return direction === "encode"
          ? btoa(unescape(encodeURIComponent(input)))
          : decodeURIComponent(escape(atob(input)));
      }
      if (mode === "url") {
        return direction === "encode" ? encodeURIComponent(input) : decodeURIComponent(input);
      }
      if (direction === "encode") {
        return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      }
      const el = document.createElement("textarea");
      el.innerHTML = input;
      return el.value;
    } catch {
      return "Invalid encoded input";
    }
  }, [mode, direction, input]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["base64", "url", "html"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold uppercase ${
              mode === m ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
            }`}
          >
            {m}
          </button>
        ))}
        <button
          onClick={() => setDirection((d) => (d === "encode" ? "decode" : "encode"))}
          className="ml-auto rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-zinc-800"
        >
          Mode: {direction === "encode" ? "Encode →" : "Decode ←"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          rows={8}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="space-y-2">
          <div className="flex justify-end">
            <CopyBtn value={output} />
          </div>
          <textarea
            readOnly
            rows={7}
            value={output}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>
      </div>
    </div>
  );
}

export function HashGeneratorTool() {
  const [input, setInput] = useState("Zenvault zero-upload verification");
  const [hmacKey, setHmacKey] = useState("");
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    const algs = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
    const enc = new TextEncoder().encode(input);
    (async () => {
      const next: Record<string, string> = {};
      for (const alg of algs) {
        let buf: ArrayBuffer;
        if (hmacKey) {
          const key = await crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(hmacKey),
            { name: "HMAC", hash: alg },
            false,
            ["sign"]
          );
          buf = await crypto.subtle.sign("HMAC", key, enc);
        } else {
          buf = await crypto.subtle.digest(alg, enc);
        }
        next[alg] = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }
      setHashes(next);
    })();
  }, [input, hmacKey]);

  return (
    <div className="space-y-4">
      <textarea
        rows={4}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Enter text to hash..."
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />
      <input
        value={hmacKey}
        onChange={(e) => setHmacKey(e.target.value)}
        placeholder="Optional HMAC secret key..."
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />
      <div className="space-y-2.5">
        {Object.entries(hashes).map(([alg, val]) => (
          <div
            key={alg}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-indigo-500">
                {hmacKey ? `HMAC-${alg}` : alg}
              </div>
              <div className="truncate font-mono text-xs">{val}</div>
            </div>
            <CopyBtn value={val} />
          </div>
        ))}
      </div>
    </div>
  );
}

function makeNanoId(len = 21): string {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b & 63]).join("");
}

function makeUuidV7(): string {
  const ms = BigInt(Date.now());
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[0] = Number((ms >> 40n) & 0xffn);
  bytes[1] = Number((ms >> 32n) & 0xffn);
  bytes[2] = Number((ms >> 24n) & 0xffn);
  bytes[3] = Number((ms >> 16n) & 0xffn);
  bytes[4] = Number((ms >> 8n) & 0xffn);
  bytes[5] = Number(ms & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function IdGeneratorTool() {
  const [kind, setKind] = useState<"uuidv4" | "uuidv7" | "nanoid">("uuidv4");
  const [count, setCount] = useState(5);
  const [nanoLen, setNanoLen] = useState(21);
  const [ids, setIds] = useState<string[]>([]);

  const generate = () => {
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      if (kind === "uuidv4") out.push(crypto.randomUUID());
      else if (kind === "uuidv7") out.push(makeUuidV7());
      else out.push(makeNanoId(nanoLen));
    }
    setIds(out);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, count, nanoLen]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="uuidv4">UUID v4 (Random)</option>
          <option value="uuidv7">UUID v7 (Time-Ordered)</option>
          <option value="nanoid">NanoID</option>
        </select>
        <label className="text-xs font-medium">
          Count:
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value))))}
            className="ml-2 w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </label>
        {kind === "nanoid" && (
          <label className="text-xs font-medium">
            Length:
            <input
              type="number"
              min={6}
              max={64}
              value={nanoLen}
              onChange={(e) => setNanoLen(Math.min(64, Math.max(6, Number(e.target.value))))}
              className="ml-2 w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
        )}
        <button
          onClick={generate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Regenerate
        </button>
        <CopyBtn value={ids.join("\n")} />
      </div>

      <textarea
        readOnly
        rows={Math.min(14, Math.max(4, count))}
        value={ids.join("\n")}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
      />
    </div>
  );
}

export function TimestampConverterTool() {
  const [epochInput, setEpochInput] = useState(String(Math.floor(Date.now() / 1000)));
  const [isoInput, setIsoInput] = useState(new Date().toISOString());

  const fromEpoch = useMemo(() => {
    const n = Number(epochInput.trim());
    if (!Number.isFinite(n)) return null;
    const ms = Math.abs(n) < 1e12 ? n * 1000 : n;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      iso: d.toISOString(),
      utc: d.toUTCString(),
      local: d.toLocaleString(),
    };
  }, [epochInput]);

  const fromIso = useMemo(() => {
    const d = new Date(isoInput);
    if (Number.isNaN(d.getTime())) return null;
    return {
      sec: Math.floor(d.getTime() / 1000),
      ms: d.getTime(),
    };
  }, [isoInput]);

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Unix Epoch → Human Date</h3>
          <button
            onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))}
            className="text-xs text-indigo-500 hover:underline"
          >
            Now
          </button>
        </div>
        <input
          value={epochInput}
          onChange={(e) => setEpochInput(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        {fromEpoch && (
          <div className="space-y-1.5 text-xs">
            <div><strong>ISO 8601:</strong> {fromEpoch.iso}</div>
            <div><strong>UTC:</strong> {fromEpoch.utc}</div>
            <div><strong>Local:</strong> {fromEpoch.local}</div>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">ISO / Date String → Unix Epoch</h3>
        <input
          value={isoInput}
          onChange={(e) => setIsoInput(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
        {fromIso && (
          <div className="space-y-1.5 text-xs font-mono">
            <div><strong>Seconds:</strong> {fromIso.sec}</div>
            <div><strong>Milliseconds:</strong> {fromIso.ms}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CodeFormatterTool() {
  const [lang, setLang] = useState<"json" | "sql" | "yaml" | "css">("sql");
  const [input, setInput] = useState(
    "select id, name, created_at from users where active = true order by created_at desc limit 25;"
  );

  const formatted = useMemo(() => {
    try {
      if (lang === "json") return JSON.stringify(JSON.parse(input), null, 2);
      if (lang === "yaml") return yaml.dump(yaml.load(input), { indent: 2 });
      if (lang === "css") {
        return input
          .replace(/\s*{\s*/g, " {\n  ")
          .replace(/;\s*/g, ";\n  ")
          .replace(/\s*}\s*/g, "\n}\n")
          .trim();
      }
      // Lightweight SQL beautifier
      const keywords = ["SELECT", "FROM", "WHERE", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "INNER JOIN", "LEFT JOIN", "VALUES", "SET"];
      let out = input.replace(/\s+/g, " ").trim();
      keywords.forEach((kw) => {
        out = out.replace(new RegExp(`\\b${kw}\\b`, "gi"), `\n${kw}`);
      });
      return out.trim();
    } catch (e) {
      return e instanceof Error ? e.message : "Format error";
    }
  }, [lang, input]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as typeof lang)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold uppercase dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="sql">SQL</option>
          <option value="json">JSON</option>
          <option value="yaml">YAML</option>
          <option value="css">CSS</option>
        </select>
        <CopyBtn value={formatted} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          rows={11}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <textarea
          readOnly
          rows={11}
          value={formatted}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>
    </div>
  );
}
