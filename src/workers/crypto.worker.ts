/// <reference lib="webworker" />

export interface CryptoWorkerRequest {
  id: string;
  buffer: ArrayBuffer;
  algorithms: ("SHA-1" | "SHA-256" | "SHA-384" | "SHA-512")[];
}

function toHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

self.onmessage = async (event: MessageEvent<CryptoWorkerRequest>) => {
  const req = event.data;
  try {
    const hashes: Record<string, string> = {};
    for (const alg of req.algorithms) {
      const digest = await crypto.subtle.digest(alg, req.buffer);
      hashes[alg] = toHex(digest);
    }
    self.postMessage({ id: req.id, ok: true, hashes });
  } catch (err) {
    self.postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : "Hashing failed",
    });
  }
};
