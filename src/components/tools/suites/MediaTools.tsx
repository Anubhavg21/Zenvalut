"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Camera,
  Download,
  Film,
  Loader2,
  Mic,
  Monitor,
  Music,
  Square,
  Video,
} from "lucide-react";
import { ToolFileDropper } from "@/components/tools/ToolShell";
import { downloadBlob } from "@/lib/utils";

export function VideoStudioTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [duration, setDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [cropMargin, setCropMargin] = useState(0);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!files[0]) {
      setVideoUrl("");
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setVideoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const exportClip = async () => {
    const vid = videoRef.current;
    if (!vid || !files[0]) return;
    setBusy(true);
    try {
      const start = Math.max(0, trimStart);
      const end = trimEnd > start ? trimEnd : vid.duration;
      const isSwapped = rotation % 180 !== 0;
      const vw = vid.videoWidth || 640;
      const vh = vid.videoHeight || 360;
      const cw = Math.max(64, vw - cropMargin * 2);
      const ch = Math.max(64, vh - cropMargin * 2);

      const canvas = document.createElement("canvas");
      canvas.width = isSwapped ? ch : cw;
      canvas.height = isSwapped ? cw : ch;
      const ctx = canvas.getContext("2d")!;

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm",
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);

      const done = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      vid.currentTime = start;
      await new Promise((r) => (vid.onseeked = r));
      recorder.start();
      await vid.play();

      const drawFrame = () => {
        if (vid.paused || vid.ended || vid.currentTime >= end) {
          vid.pause();
          recorder.stop();
          return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.drawImage(
          vid,
          cropMargin,
          cropMargin,
          cw,
          ch,
          -cw / 2,
          -ch / 2,
          cw,
          ch
        );
        ctx.restore();
        requestAnimationFrame(drawFrame);
      };
      requestAnimationFrame(drawFrame);

      await done;
      downloadBlob(
        new Blob(chunks, { type: "video/webm" }),
        files[0].name.replace(/\.[^.]+$/, "") + "-trimmed.webm"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="video/*"
        files={files}
        onFilesChange={setFiles}
        toolSlug="video-studio"
        label="Drop a video (MP4, WebM, MOV) to trim, crop, rotate, or export WebM"
      />

      {videoUrl && (
        <div className="space-y-4">
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              setDuration(d);
              setTrimEnd(Number(d.toFixed(1)));
            }}
            style={{ transform: `rotate(${rotation}deg)` }}
            className="mx-auto max-h-[50vh] rounded-2xl bg-black shadow-md"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Start (sec)</label>
              <input
                type="number"
                min={0}
                max={duration}
                step={0.1}
                value={trimStart}
                onChange={(e) => setTrimStart(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">End (sec)</label>
              <input
                type="number"
                min={0}
                max={duration}
                step={0.1}
                value={trimEnd}
                onChange={(e) => setTrimEnd(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Rotate</label>
              <select
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value={0}>0°</option>
                <option value={90}>90°</option>
                <option value={180}>180°</option>
                <option value={270}>270°</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Crop Border ({cropMargin}px)</label>
              <input
                type="range"
                min={0}
                max={160}
                step={8}
                value={cropMargin}
                onChange={(e) => setCropMargin(Number(e.target.value))}
                className="mt-2.5 w-full accent-indigo-600"
              />
            </div>
          </div>

          <button
            onClick={exportClip}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
            {busy ? "Recording Trimmed Clip..." : "Process & Download WebM"}
          </button>
        </div>
      )}
    </div>
  );
}

function encodeWav(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length * numChannels * 2;
  const buffer = new ArrayBuffer(44 + length);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < audioBuffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export function AudioStudioTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [gainPct, setGainPct] = useState(100);
  const [fadeInSec, setFadeInSec] = useState(0.5);
  const [fadeOutSec, setFadeOutSec] = useState(0.5);
  const [normalize, setNormalize] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [busy, setBusy] = useState(false);

  const processAudio = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const ctx = new AudioContext();
      const decoded = await Promise.all(
        files.map(async (f) => ctx.decodeAudioData(await f.arrayBuffer()))
      );
      await ctx.close();

      // If multiple files, join sequentially; if single file, apply trim
      const sampleRate = decoded[0].sampleRate;
      const channels = Math.max(...decoded.map((d) => d.numberOfChannels));

      let totalFrames = 0;
      const slices = decoded.map((buf, idx) => {
        const sFrame = idx === 0 && files.length === 1 ? Math.floor(trimStart * sampleRate) : 0;
        const eFrame =
          idx === 0 && files.length === 1 && trimEnd > trimStart
            ? Math.min(buf.length, Math.floor(trimEnd * sampleRate))
            : buf.length;
        const len = Math.max(1, eFrame - sFrame);
        totalFrames += len;
        return { buf, sFrame, len };
      });

      const offline = new OfflineAudioContext(channels, totalFrames, sampleRate);
      const outBuf = offline.createBuffer(channels, totalFrames, sampleRate);

      let cursor = 0;
      for (const s of slices) {
        for (let ch = 0; ch < channels; ch++) {
          const srcData = s.buf.getChannelData(Math.min(ch, s.buf.numberOfChannels - 1));
          const dstData = outBuf.getChannelData(ch);
          for (let i = 0; i < s.len; i++) {
            dstData[cursor + i] = srcData[s.sFrame + i] * (gainPct / 100);
          }
        }
        cursor += s.len;
      }

      if (normalize) {
        let peak = 0;
        for (let ch = 0; ch < channels; ch++) {
          const data = outBuf.getChannelData(ch);
          for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
        }
        if (peak > 0) {
          const factor = 0.96 / peak;
          for (let ch = 0; ch < channels; ch++) {
            const data = outBuf.getChannelData(ch);
            for (let i = 0; i < data.length; i++) data[i] *= factor;
          }
        }
      }

      const fadeInSamples = Math.min(totalFrames, Math.floor(fadeInSec * sampleRate));
      const fadeOutSamples = Math.min(totalFrames, Math.floor(fadeOutSec * sampleRate));
      for (let ch = 0; ch < channels; ch++) {
        const data = outBuf.getChannelData(ch);
        for (let i = 0; i < fadeInSamples; i++) data[i] *= i / fadeInSamples;
        for (let i = 0; i < fadeOutSamples; i++) {
          data[totalFrames - 1 - i] *= i / fadeOutSamples;
        }
      }

      const wav = encodeWav(outBuf);
      downloadBlob(wav, files.length > 1 ? "zenvault-joined.wav" : "zenvault-audio.wav");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="audio/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="audio-studio"
        label="Drop 1 audio file to trim/fade/normalize/convert to WAV, or multiple files to join"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold">Volume Gain ({gainPct}%)</label>
          <input
            type="range"
            min={10}
            max={250}
            value={gainPct}
            onChange={(e) => setGainPct(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Fade In ({fadeInSec}s)</label>
          <input
            type="range"
            min={0}
            max={5}
            step={0.25}
            value={fadeInSec}
            onChange={(e) => setFadeInSec(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Fade Out ({fadeOutSec}s)</label>
          <input
            type="range"
            min={0}
            max={5}
            step={0.25}
            value={fadeOutSec}
            onChange={(e) => setFadeOutSec(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      {files.length === 1 && (
        <div className="flex flex-wrap gap-4">
          <label className="text-xs font-medium">
            Trim Start (sec)
            <input
              type="number"
              min={0}
              step={0.5}
              value={trimStart}
              onChange={(e) => setTrimStart(Number(e.target.value))}
              className="ml-2 w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
          <label className="text-xs font-medium">
            Trim End (0 = full)
            <input
              type="number"
              min={0}
              step={0.5}
              value={trimEnd}
              onChange={(e) => setTrimEnd(Number(e.target.value))}
              className="ml-2 w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={normalize}
            onChange={(e) => setNormalize(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          Auto-Normalize Peak Loudness
        </label>

        <button
          onClick={processAudio}
          disabled={files.length === 0 || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Music className="h-4 w-4" />}
          {busy ? "Processing Audio..." : "Process & Export WAV"}
        </button>
      </div>
    </div>
  );
}

// Pure-JS uncompressed-LZW GIF89a encoder (zero external dependencies)
function encodeGifFrames(
  frames: { width: number; height: number; rgba: Uint8ClampedArray }[],
  delayCs = 20
): Blob {
  const { width, height } = frames[0];
  const bytes: number[] = [];
  const writeStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const write16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // 6-6-6 RGB web palette (216 colors padded to 256)
  const palette: number[] = [];
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette.push(r * 51, g * 51, b * 51);
      }
    }
  }
  while (palette.length < 256 * 3) palette.push(0);

  writeStr("GIF89a");
  write16(width);
  write16(height);
  bytes.push(0xf7, 0, 0); // Global color table 256 colors
  bytes.push(...palette);

  // Netscape looping extension
  bytes.push(0x21, 0xff, 0x0b);
  writeStr("NETSCAPE2.0");
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    write16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    write16(0);
    write16(0);
    write16(width);
    write16(height);
    bytes.push(0x00);

    // LZW Minimum Code Size = 8
    bytes.push(0x08);
    // Write uncompressed clear-code chunks (valid GIF LZW stream!)
    const pixels = new Uint8Array(width * height);
    for (let i = 0; i < pixels.length; i++) {
      const r = Math.round(frame.rgba[i * 4] / 51);
      const g = Math.round(frame.rgba[i * 4 + 1] / 51);
      const b = Math.round(frame.rgba[i * 4 + 2] / 51);
      pixels[i] = r * 36 + g * 6 + b;
    }

    // 9-bit bitstream with frequent Clear codes (256) so no dictionary overflow
    let bitBuf = 0;
    let bitCount = 0;
    const subBlock: number[] = [];
    const flushSub = () => {
      if (subBlock.length > 0) {
        bytes.push(subBlock.length, ...subBlock);
        subBlock.length = 0;
      }
    };
    const pushBits = (code: number, size: number) => {
      bitBuf |= code << bitCount;
      bitCount += size;
      while (bitCount >= 8) {
        subBlock.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
        if (subBlock.length === 254) flushSub();
      }
    };

    pushBits(256, 9); // Clear
    for (let i = 0; i < pixels.length; i++) {
      pushBits(pixels[i], 9);
      if ((i + 1) % 120 === 0) pushBits(256, 9);
    }
    pushBits(257, 9); // EOI
    if (bitCount > 0) subBlock.push(bitBuf & 0xff);
    flushSub();
    bytes.push(0x00); // Block terminator
  }

  bytes.push(0x3b); // Trailer
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

export function GifMakerTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [fps, setFps] = useState(5);
  const [busy, setBusy] = useState(false);

  const createGifFromImages = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const targetW = 480;
      const firstBmp = await createImageBitmap(files[0]);
      const targetH = Math.max(60, Math.round((firstBmp.height / firstBmp.width) * targetW));
      firstBmp.close();

      const frames: { width: number; height: number; rgba: Uint8ClampedArray }[] = [];
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d")!;

      if (files[0].type.startsWith("video/")) {
        const vid = document.createElement("video");
        vid.src = URL.createObjectURL(files[0]);
        vid.muted = true;
        await new Promise((r) => (vid.onloadedmetadata = r));
        const total = Math.min(25, Math.max(4, Math.floor(vid.duration * fps)));
        for (let i = 0; i < total; i++) {
          vid.currentTime = (i / total) * Math.min(vid.duration, 5);
          await new Promise((r) => (vid.onseeked = r));
          ctx.drawImage(vid, 0, 0, targetW, targetH);
          frames.push({
            width: targetW,
            height: targetH,
            rgba: ctx.getImageData(0, 0, targetW, targetH).data,
          });
        }
        URL.revokeObjectURL(vid.src);
      } else {
        for (const f of files) {
          const bmp = await createImageBitmap(f);
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(bmp, 0, 0, targetW, targetH);
          bmp.close();
          frames.push({
            width: targetW,
            height: targetH,
            rgba: ctx.getImageData(0, 0, targetW, targetH).data,
          });
        }
      }

      const gif = encodeGifFrames(frames, Math.round(100 / fps));
      downloadBlob(gif, "zenvault-animated.gif");
    } finally {
      setBusy(false);
    }
  };

  const extractFramesZip = async () => {
    if (!files[0] || !files[0].type.startsWith("video/")) return;
    setBusy(true);
    try {
      const vid = document.createElement("video");
      vid.src = URL.createObjectURL(files[0]);
      vid.muted = true;
      await new Promise((r) => (vid.onloadedmetadata = r));
      const canvas = document.createElement("canvas");
      canvas.width = vid.videoWidth;
      canvas.height = vid.videoHeight;
      const ctx = canvas.getContext("2d")!;
      const zip = new JSZip();
      const count = 12;
      for (let i = 0; i < count; i++) {
        vid.currentTime = (i / count) * vid.duration;
        await new Promise((r) => (vid.onseeked = r));
        ctx.drawImage(vid, 0, 0);
        const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/png"));
        zip.file(`frame-${String(i + 1).padStart(2, "0")}.png`, blob);
      }
      URL.revokeObjectURL(vid.src);
      downloadBlob(await zip.generateAsync({ type: "blob" }), "zenvault-video-frames.zip");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDropper
        accept="image/*,video/*"
        multiple
        files={files}
        onFilesChange={setFiles}
        toolSlug="gif-maker"
        label="Drop multiple images or a video to build an animated GIF or extract PNG frames"
      />

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-semibold">
          Frame Rate ({fps} FPS)
          <input
            type="range"
            min={1}
            max={15}
            value={fps}
            onChange={(e) => setFps(Number(e.target.value))}
            className="ml-2 accent-indigo-600"
          />
        </label>

        <button
          onClick={createGifFromImages}
          disabled={files.length === 0 || busy}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-45"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Create & Download GIF
        </button>

        {files[0]?.type.startsWith("video/") && (
          <button
            onClick={extractFramesZip}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-45"
          >
            Extract 12 PNG Frames (ZIP)
          </button>
        )}
      </div>
    </div>
  );
}

export function MediaRecorderTool() {
  const [mode, setMode] = useState<"screen" | "webcam" | "voice">("screen");
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);

  const start = async () => {
    setRecordedUrl("");
    setRecordedBlob(null);
    const stream =
      mode === "screen"
        ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        : mode === "webcam"
        ? await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        : await navigator.mediaDevices.getUserMedia({ audio: true });

    streamRef.current = stream;
    if (liveVideoRef.current && mode !== "voice") {
      liveVideoRef.current.srcObject = stream;
      liveVideoRef.current.play();
    }

    const mime = mode === "voice" ? "audio/webm" : "video/webm";
    const rec = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported(mime) ? mime : undefined,
    });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      setRecordedBlob(blob);
      setRecordedUrl(URL.createObjectURL(blob));
      stream.getTracks().forEach((t) => t.stop());
    };
    recorderRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const stop = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[
          { id: "screen", label: "Screen Capture", icon: Monitor },
          { id: "webcam", label: "Webcam Video", icon: Camera },
          { id: "voice", label: "Voice Audio", icon: Mic },
        ].map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id as typeof mode)}
              disabled={recording}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-semibold ${
                mode === m.id
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                  : "border-slate-200 dark:border-zinc-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="flex gap-3">
        {!recording ? (
          <button
            onClick={start}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <Video className="h-4 w-4" />
            Start Local Recording
          </button>
        ) : (
          <button
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-zinc-700"
          >
            <Square className="h-4 w-4 fill-current" />
            Stop Recording
          </button>
        )}

        {recordedBlob && (
          <button
            onClick={() =>
              downloadBlob(
                recordedBlob,
                `zenvault-${mode}-${Date.now()}.webm`
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            Save Recording
          </button>
        )}
      </div>

      {mode !== "voice" && (
        <video
          ref={liveVideoRef}
          muted
          className={`w-full max-h-[45vh] rounded-2xl bg-black ${recording ? "block" : "hidden"}`}
        />
      )}

      {recordedUrl &&
        (mode === "voice" ? (
          <audio src={recordedUrl} controls className="w-full" />
        ) : (
          <video src={recordedUrl} controls className="w-full max-h-[50vh] rounded-2xl bg-black" />
        ))}
    </div>
  );
}
