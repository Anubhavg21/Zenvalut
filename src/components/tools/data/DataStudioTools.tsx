"use client";

import React, { useMemo, useState } from "react";
import Papa from "papaparse";
import yaml from "js-yaml";
import { diffLines } from "diff";
import { BarChart3, Check, Copy, Download, Sparkles } from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { downloadText } from "@/lib/utils";

const SAMPLE_CSV = `month,category,revenue,orders
Jan,PDF Tools,4200,140
Feb,Image Studio,5100,180
Mar,Data Studio,6400,210
Apr,Developer,5900,195
May,Security,7800,260
Jun,PDF Tools,8500,290`;

export function CsvStudioTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [search, setSearch] = useState("");
  const [chartCol, setChartCol] = useState<string>("");
  const [labelCol, setLabelCol] = useState<string>("");

  const handleFiles = async (next: File[]) => {
    setFiles(next);
    if (next[0]) setCsvText(await next[0].text());
  };

  const parsed = useMemo(() => {
    const res = Papa.parse<Record<string, string>>(csvText.trim(), {
      header: true,
      skipEmptyLines: true,
    });
    return {
      headers: res.meta.fields ?? [],
      rows: res.data ?? [],
    };
  }, [csvText]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parsed.rows;
    return parsed.rows.filter((row) =>
      Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [parsed.rows, search]);

  const profile = useMemo(() => {
    return parsed.headers.map((col) => {
      const vals = parsed.rows.map((r) => r[col] ?? "");
      const nonEmpty = vals.filter((v) => v !== "").length;
      const numericVals = vals.map(Number).filter((n) => !Number.isNaN(n) && n !== 0 || vals.includes("0"));
      const isNum = numericVals.length > vals.length * 0.6;
      const sum = isNum ? numericVals.reduce((a, b) => a + b, 0) : 0;
      return {
        col,
        nonEmpty,
        unique: new Set(vals).size,
        isNum,
        avg: isNum && numericVals.length ? (sum / numericVals.length).toFixed(1) : null,
      };
    });
  }, [parsed]);

  const cleanWhitespaceAndDupes = () => {
    const seen = new Set<string>();
    const cleaned = parsed.rows
      .map((r) => {
        const next: Record<string, string> = {};
        for (const k of parsed.headers) next[k] = String(r[k] ?? "").trim();
        return next;
      })
      .filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    setCsvText(Papa.unparse(cleaned));
  };

  const numericCols = profile.filter((p) => p.isNum).map((p) => p.col);
  const activeNumCol = chartCol || numericCols[0] || "";
  const activeLblCol = labelCol || parsed.headers[0] || "";

  const chartBars = useMemo(() => {
    if (!activeNumCol) return [];
    return filteredRows.slice(0, 16).map((r, i) => ({
      label: String(r[activeLblCol] ?? `#${i + 1}`),
      value: Number(r[activeNumCol]) || 0,
    }));
  }, [filteredRows, activeNumCol, activeLblCol]);

  const maxBar = Math.max(1, ...chartBars.map((b) => b.value));

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept=".csv,.tsv,text/csv"
        files={files}
        onFilesChange={handleFiles}
        toolSlug="csv-studio"
        label="Drop a CSV/TSV file to explore, clean, profile, and chart"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter rows..."
          className="w-60 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={cleanWhitespaceAndDupes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Trim & Deduplicate Rows
          </button>
          <button
            onClick={() => downloadText(Papa.unparse(filteredRows), "zenvault-cleaned.csv", "text/csv")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => downloadText(JSON.stringify(filteredRows, null, 2), "zenvault-data.json", "application/json")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            Export JSON
          </button>
        </div>
      </div>

      {/* Column Profile */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {profile.map((p) => (
          <div
            key={p.col}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="truncate font-semibold text-slate-900 dark:text-zinc-100">{p.col}</div>
            <div className="mt-1 text-slate-500">
              {p.nonEmpty} filled • {p.unique} unique {p.avg ? `• avg ${p.avg}` : ""}
            </div>
          </div>
        ))}
      </div>

      {/* Mini SVG Chart */}
      {chartBars.length > 0 && (
        <div className="rounded-2xl border border-slate-200 p-4 dark:border-zinc-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              Quick Chart ({activeNumCol} by {activeLblCol})
            </span>
            <div className="flex gap-2">
              <select
                value={activeLblCol}
                onChange={(e) => setLabelCol(e.target.value)}
                className="rounded-lg border px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <select
                value={activeNumCol}
                onChange={(e) => setChartCol(e.target.value)}
                className="rounded-lg border px-2 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                {numericCols.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex h-36 items-end gap-2 overflow-x-auto pt-4">
            {chartBars.map((b, i) => (
              <div key={i} className="flex min-w-[40px] flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-medium text-slate-500">{b.value}</span>
                <div
                  style={{ height: `${Math.max(6, (b.value / maxBar) * 90)}px` }}
                  className="w-full max-w-[36px] rounded-t-md bg-gradient-to-t from-indigo-600 to-cyan-500"
                />
                <span className="max-w-[54px] truncate text-[10px] text-slate-500">{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="max-h-80 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-slate-100 dark:bg-zinc-900">
            <tr>
              {parsed.headers.map((h) => (
                <th key={h} className="px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {filteredRows.slice(0, 150).map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                {parsed.headers.map((h) => (
                  <td key={h} className="px-3 py-1.5 text-slate-700 dark:text-zinc-300">
                    {row[h]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function inferSchema(val: unknown): Record<string, unknown> {
  if (val === null) return { type: "null" };
  if (Array.isArray(val)) {
    return {
      type: "array",
      items: val.length > 0 ? inferSchema(val[0]) : {},
    };
  }
  if (typeof val === "object") {
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      props[k] = inferSchema(v);
    }
    return { type: "object", properties: props, required: Object.keys(props) };
  }
  return { type: typeof val };
}

function queryPath(obj: any, path: string): unknown {
  const parts = path
    .replace(/^\$\.?/, "")
    .split(".")
    .filter(Boolean);
  let curr = obj;
  for (const part of parts) {
    if (curr == null) return undefined;
    const match = part.match(/^(\w+)?\[(\d+)\]$/);
    if (match) {
      if (match[1]) curr = curr[match[1]];
      curr = Array.isArray(curr) ? curr[Number(match[2])] : undefined;
    } else {
      curr = curr[part];
    }
  }
  return curr;
}

export function JsonStudioTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [tab, setTab] = useState<"format" | "path" | "schema" | "diff">("format");
  const [input, setInput] = useState(
    '{\n  "app": "Zenvault",\n  "privacy": "zero-upload",\n  "features": ["pdf", "images", "data"],\n  "metrics": { "tools": 52, "offline": true }\n}'
  );
  const [compareInput, setCompareInput] = useState(
    '{\n  "app": "Zenvault",\n  "privacy": "100% client-side",\n  "features": ["pdf", "images", "data", "ocr"],\n  "metrics": { "tools": 55, "offline": true }\n}'
  );
  const [pathExpr, setPathExpr] = useState("$.features[0]");
  const [copied, setCopied] = useState(false);

  const handleFiles = async (next: File[]) => {
    setFiles(next);
    if (next[0]) setInput(await next[0].text());
  };

  const parsedResult = useMemo(() => {
    try {
      const obj = JSON.parse(input);
      return { ok: true as const, data: obj };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid JSON" };
    }
  }, [input]);

  const output = useMemo(() => {
    if (!parsedResult.ok) return parsedResult.error;
    if (tab === "format") return JSON.stringify(parsedResult.data, null, 2);
    if (tab === "path") return JSON.stringify(queryPath(parsedResult.data, pathExpr), null, 2) ?? "undefined";
    if (tab === "schema") return JSON.stringify(inferSchema(parsedResult.data), null, 2);
    return "";
  }, [parsedResult, tab, pathExpr]);

  const diffParts = useMemo(() => {
    if (tab !== "diff") return [];
    try {
      const a = JSON.stringify(JSON.parse(input), null, 2);
      const b = JSON.stringify(JSON.parse(compareInput), null, 2);
      return diffLines(a, b);
    } catch {
      return diffLines(input, compareInput);
    }
  }, [tab, input, compareInput]);

  return (
    <div className="space-y-4">
      <ToolFileDropper
        accept=".json,application/json"
        files={files}
        onFilesChange={handleFiles}
        toolSlug="json-studio"
        label="Drop a JSON file or paste JSON below"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "format", label: "Format & Validate" },
            { id: "path", label: "Path Query" },
            { id: "schema", label: "Infer JSON Schema" },
            { id: "diff", label: "JSON Diff" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              if (parsedResult.ok) setInput(JSON.stringify(parsedResult.data));
            }}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
          >
            Minify
          </button>
          <button
            onClick={() => {
              if (parsedResult.ok) setInput(JSON.stringify(parsedResult.data, null, 2));
            }}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-zinc-800"
          >
            Prettify
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-indigo-600"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </button>
        </div>
      </div>

      {tab === "path" && (
        <input
          value={pathExpr}
          onChange={(e) => setPathExpr(e.target.value)}
          placeholder="$.metrics.tools or $.features[0]"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold">Input JSON</span>
            <span className={parsedResult.ok ? "text-emerald-600" : "text-rose-500"}>
              {parsedResult.ok ? "✓ Valid JSON" : "✗ Syntax Error"}
            </span>
          </div>
          <textarea
            rows={14}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
          />
        </div>

        <div>
          <div className="mb-1 text-xs font-semibold">
            {tab === "diff" ? "Compare JSON (B)" : "Result"}
          </div>
          {tab === "diff" ? (
            <textarea
              rows={14}
              value={compareInput}
              onChange={(e) => setCompareInput(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-zinc-800 dark:bg-zinc-950"
            />
          ) : (
            <textarea
              readOnly
              rows={14}
              value={output}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
          )}
        </div>
      </div>

      {tab === "diff" && (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
          {diffParts.map((part, i) => (
            <pre
              key={i}
              className={
                part.added
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : part.removed
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  : "text-slate-500"
              }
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

function toTypeScript(data: unknown, rootName = "RootRecord"): string {
  const sample = Array.isArray(data) ? data[0] : data;
  if (!sample || typeof sample !== "object") return `export type ${rootName} = ${typeof sample};`;
  const lines = [`export interface ${rootName} {`];
  for (const [k, v] of Object.entries(sample as Record<string, unknown>)) {
    const tsType =
      v === null
        ? "null"
        : Array.isArray(v)
        ? `${typeof v[0] === "object" ? "Record<string, unknown>" : typeof v[0] || "unknown"}[]`
        : typeof v === "object"
        ? "Record<string, unknown>"
        : typeof v;
    lines.push(`  ${/^[a-zA-Z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${tsType};`);
  }
  lines.push("}");
  return lines.join("\n");
}

function toSqlInserts(data: unknown, table = "records"): string {
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0 || typeof rows[0] !== "object" || !rows[0]) return "-- No rows";
  const cols = Object.keys(rows[0] as Record<string, unknown>);
  return rows
    .map((r) => {
      const rec = r as Record<string, unknown>;
      const vals = cols.map((c) => {
        const v = rec[c];
        if (v === null || v === undefined) return "NULL";
        if (typeof v === "number" || typeof v === "boolean") return String(v);
        return `'${String(v).replace(/'/g, "''")}'`;
      });
      return `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${vals.join(", ")});`;
    })
    .join("\n");
}

export function DataConverterTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [fromFmt, setFromFmt] = useState<"json" | "csv" | "yaml">("json");
  const [toFmt, setToFmt] = useState<"json" | "csv" | "yaml" | "sql" | "ts">("yaml");
  const [input, setInput] = useState(
    '[\n  { "id": 1, "name": "Alice", "role": "Engineer", "active": true },\n  { "id": 2, "name": "Bob", "role": "Designer", "active": false }\n]'
  );

  const handleFiles = async (next: File[]) => {
    setFiles(next);
    if (!next[0]) return;
    const f = next[0];
    const lower = f.name.toLowerCase();
    if (lower.endsWith(".csv")) setFromFmt("csv");
    else if (lower.endsWith(".yaml") || lower.endsWith(".yml")) setFromFmt("yaml");
    else setFromFmt("json");
    setInput(await f.text());
  };

  const output = useMemo(() => {
    try {
      let data: unknown;
      if (fromFmt === "json") data = JSON.parse(input);
      else if (fromFmt === "csv") data = Papa.parse(input.trim(), { header: true, dynamicTyping: true }).data;
      else data = yaml.load(input);

      if (toFmt === "json") return JSON.stringify(data, null, 2);
      if (toFmt === "yaml") return yaml.dump(data);
      if (toFmt === "csv") return Papa.unparse(Array.isArray(data) ? data : [data]);
      if (toFmt === "sql") return toSqlInserts(data);
      return toTypeScript(data);
    } catch (e) {
      return `Conversion Error: ${e instanceof Error ? e.message : "Check input syntax"}`;
    }
  }, [input, fromFmt, toFmt]);

  return (
    <div className="space-y-4">
      <ToolFileDropper
        accept=".json,.csv,.yaml,.yml"
        files={files}
        onFilesChange={handleFiles}
        toolSlug="data-converter"
        label="Drop JSON, CSV, or YAML to convert between formats (CSV ↔ JSON ↔ YAML ↔ SQL ↔ TypeScript)"
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold">From</span>
        <select
          value={fromFmt}
          onChange={(e) => setFromFmt(e.target.value as typeof fromFmt)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="json">JSON</option>
          <option value="csv">CSV</option>
          <option value="yaml">YAML</option>
        </select>

        <span className="text-xs font-semibold">→ To</span>
        <select
          value={toFmt}
          onChange={(e) => setToFmt(e.target.value as typeof toFmt)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="yaml">YAML</option>
          <option value="json">JSON</option>
          <option value="csv">CSV</option>
          <option value="sql">SQL INSERTs</option>
          <option value="ts">TypeScript Interface</option>
        </select>

        <button
          onClick={() => downloadText(output, `converted.${toFmt === "ts" ? "ts" : toFmt}`)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Download Output
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <textarea
          rows={13}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
        <textarea
          readOnly
          rows={13}
          value={output}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>
    </div>
  );
}
