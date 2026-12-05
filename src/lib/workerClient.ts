import type { PdfWorkerRequest } from "@/workers/pdf.worker";
import type { ImageWorkerRequest } from "@/workers/image.worker";
import type { CryptoWorkerRequest } from "@/workers/crypto.worker";

type PdfWorkerResponse =
  | { id: string; ok: true; results: { name: string; buffer: ArrayBuffer }[] }
  | { id: string; ok: false; error: string };

type ImageWorkerResponse =
  | {
      id: string;
      ok: true;
      buffer: ArrayBuffer;
      width: number;
      height: number;
      size: number;
      mime: string;
    }
  | { id: string; ok: false; error: string };

type CryptoWorkerResponse =
  | { id: string; ok: true; hashes: Record<string, string> }
  | { id: string; ok: false; error: string };

type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never;

export function runPdfWorker(
  payload: DistributiveOmit<PdfWorkerRequest, "id">,
  transfer: Transferable[] = []
): Promise<{ name: string; buffer: ArrayBuffer }[]> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const worker = new Worker(
      new URL("../workers/pdf.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (e: MessageEvent<PdfWorkerResponse>) => {
      worker.terminate();
      if (e.data.ok) resolve(e.data.results);
      else reject(new Error(e.data.error));
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || "PDF Worker error"));
    };
    worker.postMessage({ ...payload, id }, transfer);
  });
}

export function runImageWorker(
  payload: Omit<ImageWorkerRequest, "id">,
  transfer: Transferable[] = []
): Promise<{
  buffer: ArrayBuffer;
  width: number;
  height: number;
  size: number;
  mime: string;
}> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const worker = new Worker(
      new URL("../workers/image.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (e: MessageEvent<ImageWorkerResponse>) => {
      worker.terminate();
      if (e.data.ok) resolve(e.data);
      else reject(new Error(e.data.error));
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || "Image Worker error"));
    };
    worker.postMessage({ ...payload, id }, transfer);
  });
}

export function runCryptoWorker(
  payload: Omit<CryptoWorkerRequest, "id">,
  transfer: Transferable[] = []
): Promise<Record<string, string>> {
  return new Promise((resolve, reject) => {
    const id = crypto.randomUUID();
    const worker = new Worker(
      new URL("../workers/crypto.worker.ts", import.meta.url),
      { type: "module" }
    );
    worker.onmessage = (e: MessageEvent<CryptoWorkerResponse>) => {
      worker.terminate();
      if (e.data.ok) resolve(e.data.hashes);
      else reject(new Error(e.data.error));
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || "Crypto Worker error"));
    };
    worker.postMessage({ ...payload, id }, transfer);
  });
}
