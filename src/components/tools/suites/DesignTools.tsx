"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToOklch(r: number, g: number, b: number): string {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(a * a + bk * bk);
  let H = (Math.atan2(bk, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

export function ColorPaletteTool() {
  const [hex, setHex] = useState("#6366f1");
  const [copied, setCopied] = useState<string | null>(null);

  const info = useMemo(() => {
    const [r, g, b] = hexToRgb(hex);
    const [h, s, l] = rgbToHsl(r, g, b);
    const oklch = rgbToOklch(r, g, b);
    const shades = [92, 82, 70, 58, 48, 38, 28, 18].map((light) => `hsl(${h}, ${s}%, ${light}%)`);
    const harmonies = [
      { name: "Base", color: `hsl(${h}, ${s}%, ${l}%)` },
      { name: "Complementary", color: `hsl(${(h + 180) % 360}, ${s}%, ${l}%)` },
      { name: "Analogous +30°", color: `hsl(${(h + 30) % 360}, ${s}%, ${l}%)` },
      { name: "Triadic +120°", color: `hsl(${(h + 120) % 360}, ${s}%, ${l}%)` },
      { name: "Triadic +240°", color: `hsl(${(h + 240) % 360}, ${s}%, ${l}%)` },
    ];
    return {
      hex: hex.toUpperCase(),
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: `hsl(${h}, ${s}%, ${l}%)`,
      oklch,
      shades,
      harmonies,
    };
  }, [hex]);

  const copy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopied(val);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="color"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          className="h-14 w-20 cursor-pointer rounded-xl border border-slate-200 p-1 dark:border-zinc-800"
        />
        <input
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-800 dark:bg-zinc-950"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "HEX", val: info.hex },
          { label: "RGB", val: info.rgb },
          { label: "HSL", val: info.hsl },
          { label: "OKLCH", val: info.oklch },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => copy(item.val)}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div>
              <div className="text-[10px] font-bold text-indigo-500">{item.label}</div>
              <div className="font-mono text-xs">{item.val}</div>
            </div>
            {copied === item.val ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
          </button>
        ))}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Scale Shades
        </h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {info.shades.map((c, i) => (
            <button
              key={i}
              onClick={() => copy(c)}
              style={{ background: c }}
              className="h-14 rounded-xl shadow-xs transition hover:scale-105"
              title={c}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Color Harmonies
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {info.harmonies.map((h) => (
            <button
              key={h.name}
              onClick={() => copy(h.color)}
              className="overflow-hidden rounded-xl border border-slate-200 text-left dark:border-zinc-800"
            >
              <div style={{ background: h.color }} className="h-14 w-full" />
              <div className="p-2 text-[11px] font-medium">{h.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GradientGeneratorTool() {
  const [type, setType] = useState<"linear" | "radial" | "conic">("linear");
  const [angle, setAngle] = useState(135);
  const [c1, setC1] = useState("#6366f1");
  const [c2, setC2] = useState("#06b6d4");
  const [c3, setC3] = useState("#ec4899");
  const [useThird, setUseThird] = useState(false);

  const css = useMemo(() => {
    const stops = useThird ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c2}`;
    if (type === "linear") return `background: linear-gradient(${angle}deg, ${stops});`;
    if (type === "radial") return `background: radial-gradient(circle, ${stops});`;
    return `background: conic-gradient(from ${angle}deg, ${stops});`;
  }, [type, angle, c1, c2, c3, useThird]);

  const previewBg = css.replace("background:", "").replace(";", "").trim();

  return (
    <div className="space-y-5">
      <div
        style={{ background: previewBg }}
        className="h-48 w-full rounded-2xl border border-slate-200 shadow-inner dark:border-zinc-800"
      />

      <div className="flex flex-wrap items-center gap-4">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as typeof type)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value="linear">Linear</option>
          <option value="radial">Radial</option>
          <option value="conic">Conic</option>
        </select>

        {type !== "radial" && (
          <label className="text-xs font-medium">
            Angle ({angle}°)
            <input
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="ml-2 accent-indigo-600"
            />
          </label>
        )}

        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="h-9 w-12 rounded-lg" />
        <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="h-9 w-12 rounded-lg" />
        {useThird && (
          <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} className="h-9 w-12 rounded-lg" />
        )}
        <label className="flex items-center gap-1.5 text-xs font-medium">
          <input type="checkbox" checked={useThird} onChange={(e) => setUseThird(e.target.checked)} />
          3rd Stop
        </label>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
        <span>{css}</span>
        <button
          onClick={() => navigator.clipboard.writeText(css)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 font-sans text-xs font-semibold text-white"
        >
          Copy CSS
        </button>
      </div>
    </div>
  );
}

export function CssToolsStudio() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(18);
  const [blur, setBlur] = useState(40);
  const [spread, setSpread] = useState(-8);
  const [opacity, setOpacity] = useState(0.22);
  const [radius, setRadius] = useState(24);
  const [glassBlur, setGlassBlur] = useState(14);

  const css = `border-radius: ${radius}px;\nbox-shadow: ${x}px ${y}px ${blur}px ${spread}px rgba(15, 23, 42, ${opacity});\nbackdrop-filter: blur(${glassBlur}px);`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        {[
          { label: "Offset X", val: x, set: setX, min: -40, max: 40 },
          { label: "Offset Y", val: y, set: setY, min: -40, max: 60 },
          { label: "Blur", val: blur, set: setBlur, min: 0, max: 100 },
          { label: "Spread", val: spread, set: setSpread, min: -30, max: 30 },
          { label: "Border Radius", val: radius, set: setRadius, min: 0, max: 64 },
          { label: "Glass Blur", val: glassBlur, set: setGlassBlur, min: 0, max: 32 },
        ].map((s) => (
          <div key={s.label}>
            <div className="flex justify-between text-xs font-medium">
              <span>{s.label}</span>
              <span>{s.val}px</span>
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
        <div>
          <div className="flex justify-between text-xs font-medium">
            <span>Shadow Opacity</span>
            <span>{opacity}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.8}
            step={0.02}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      <div className="space-y-4 lg:col-span-7">
        <div className="flex h-64 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-cyan-500/20 p-6">
          <div
            style={{
              borderRadius: `${radius}px`,
              boxShadow: `${x}px ${y}px ${blur}px ${spread}px rgba(15, 23, 42, ${opacity})`,
              backdropFilter: `blur(${glassBlur}px)`,
            }}
            className="flex h-36 w-56 items-center justify-center border border-white/40 bg-white/65 text-sm font-semibold text-slate-900 dark:bg-zinc-900/65 dark:text-zinc-100"
          >
            Zenvault Card
          </div>
        </div>
        <pre className="rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950">
          {css}
        </pre>
      </div>
    </div>
  );
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => srgbToLinear(v));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ContrastCheckerTool() {
  const [fg, setFg] = useState("#0f172a");
  const [bg, setBg] = useState("#f8fafc");

  const ratio = useMemo(() => {
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }, [fg, bg]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-xs font-semibold">
          Foreground
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-9 w-12 rounded-lg" />
          <span className="font-mono">{fg}</span>
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold">
          Background
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-9 w-12 rounded-lg" />
          <span className="font-mono">{bg}</span>
        </label>
      </div>

      <div
        style={{ color: fg, backgroundColor: bg }}
        className="rounded-2xl border border-slate-200 p-6 dark:border-zinc-800"
      >
        <div className="text-2xl font-bold">Contrast Ratio: {ratio.toFixed(2)} : 1</div>
        <p className="mt-1 text-sm">
          The quick brown fox jumps over the lazy dog. Accessible UI guarantees effortless readability.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "AA Normal (4.5:1)", pass: ratio >= 4.5 },
          { label: "AA Large (3.0:1)", pass: ratio >= 3.0 },
          { label: "AAA Normal (7.0:1)", pass: ratio >= 7.0 },
          { label: "AAA Large (4.5:1)", pass: ratio >= 4.5 },
        ].map((item) => (
          <div
            key={item.label}
            className={`rounded-xl border p-3 text-xs font-semibold ${
              item.pass
                ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
            }`}
          >
            {item.pass ? "PASS" : "FAIL"} — {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

const PAIRS = [
  {
    name: "Modern SaaS",
    heading: "Inter, system-ui, sans-serif",
    body: "Inter, system-ui, sans-serif",
    desc: "Clean geometric precision for dashboards and tools.",
  },
  {
    name: "Editorial Serif",
    heading: "Georgia, Cambria, serif",
    body: "system-ui, -apple-system, sans-serif",
    desc: "High-trust editorial contrast for articles and reports.",
  },
  {
    name: "Technical Mono",
    heading: "ui-monospace, SFMono-Regular, monospace",
    body: "system-ui, sans-serif",
    desc: "Developer-centric authority for docs and changelogs.",
  },
];

export function FontPairingTool() {
  const [selected, setSelected] = useState(PAIRS[0]);
  const [baseSize, setBaseSize] = useState(16);
  const [scale, setScale] = useState(1.25);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        {PAIRS.map((p) => (
          <button
            key={p.name}
            onClick={() => setSelected(p)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
              selected.name === p.name ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-zinc-800"
            }`}
          >
            {p.name}
          </button>
        ))}
        <label className="ml-auto text-xs font-medium">
          Base ({baseSize}px)
          <input
            type="range"
            min={14}
            max={20}
            value={baseSize}
            onChange={(e) => setBaseSize(Number(e.target.value))}
            className="ml-2 accent-indigo-600"
          />
        </label>
        <select
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
        >
          <option value={1.125}>1.125 Major Second</option>
          <option value={1.25}>1.25 Major Third</option>
          <option value={1.333}>1.333 Perfect Fourth</option>
        </select>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 p-6 dark:border-zinc-800">
        <h1
          style={{
            fontFamily: selected.heading,
            fontSize: `${Math.round(baseSize * scale * scale * scale)}px`,
          }}
          className="font-bold leading-tight"
        >
          Everything you need. Nothing leaves your device.
        </h1>
        <h2
          style={{
            fontFamily: selected.heading,
            fontSize: `${Math.round(baseSize * scale * scale)}px`,
          }}
          className="font-semibold text-indigo-600 dark:text-indigo-400"
        >
          {selected.name} — {selected.desc}
        </h2>
        <p
          style={{ fontFamily: selected.body, fontSize: `${baseSize}px` }}
          className="max-w-2xl leading-relaxed text-slate-600 dark:text-zinc-300"
        >
          Zenvault pairs crisp typography with zero-latency client-side Web Workers. Every pixel, font scale, and PDF page renders strictly inside your browser sandbox.
        </p>
      </div>
    </div>
  );
}
