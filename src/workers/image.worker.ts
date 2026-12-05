/// <reference lib="webworker" />

export interface ImageWorkerRequest {
  id: string;
  buffer: ArrayBuffer;
  mime: string;
  targetMime: string;
  quality: number;
  width?: number;
  height?: number;
  scale?: number;
}

self.onmessage = async (event: MessageEvent<ImageWorkerRequest>) => {
  const req = event.data;
  try {
    const blob = new Blob([req.buffer], { type: req.mime });
    const bitmap = await createImageBitmap(blob);

    let targetW = req.width || bitmap.width;
    let targetH = req.height || bitmap.height;
    if (req.scale && req.scale !== 1) {
      targetW = Math.max(1, Math.round(bitmap.width * req.scale));
      targetH = Math.max(1, Math.round(bitmap.height * req.scale));
    }

    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("OffscreenCanvas 2D context unavailable.");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const outBlob = await canvas.convertToBlob({
      type: req.targetMime,
      quality: req.quality,
    });
    const outBuffer = await outBlob.arrayBuffer();

    self.postMessage(
      {
        id: req.id,
        ok: true,
        buffer: outBuffer,
        width: targetW,
        height: targetH,
        size: outBuffer.byteLength,
        mime: outBlob.type,
      },
      [outBuffer]
    );
  } catch (err) {
    self.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : "Image worker failed",
    });
  }
};
