import type { BearerToken, DeviceId, PowChallenge } from "../types";

export const BASE_URL = "https://chat.deepseek.com";
const POW_WORKER_URL =
  "https://fe-static.deepseek.com/chat/static/37627.ebf6d8f55d.js";

export interface ClientConfig {
  token?: BearerToken;
  deviceId?: DeviceId;
}

/**
 * Generate a fresh device id.
 *
 * Live traffic shows `device_id` as a UUID v4 string (e.g.
 * `c4a28e56-20d1-4938-bff7-2ad72ace54ae`) persisted in `localStorage`.
 * Earlier drafts assumed a SHA-512 fingerprint or a base64 random blob –
 * both disproved by inspecting the `did` query parameter sent to
 * `/api/v0/client/settings`. We emit a v4 UUID to match the observed shape.
 */
export function generateDeviceId(): DeviceId {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
    .slice(6, 8)
    .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

export function getHeaders(
  config: ClientConfig,
  additionalHeaders?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    "x-client-locale": "en",
    "x-client-bundle-id": "com.deepseek.chat",
    "x-client-timezone-offset": (
      new Date().getTimezoneOffset() * -60
    ).toString(),
    "x-app-version": "2.0.0",
    "x-client-version": "2.0.0",
    "x-client-platform": "web",
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
    "accept": "*/*",
    ...additionalHeaders,
  };

  if (config.token) {
    headers["authorization"] = `Bearer ${config.token}`;
  }

  return headers;
}

export async function apiRequest<T>(
  config: ClientConfig,
  method: string,
  path: string,
  body?: unknown,
  additionalHeaders?: Record<string, string>
): Promise<T> {
  const headers = getHeaders(config, {
    ...(body ? { "content-type": "application/json" } : {}),
    ...additionalHeaders,
  });

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export async function* sseRequest(
  config: ClientConfig,
  path: string,
  body?: unknown,
  additionalHeaders?: Record<string, string>
): AsyncGenerator<{ event?: string; data: string }, void, unknown> {
  const headers = getHeaders(config, {
    "content-type": body ? "application/json" : "*/*",
    "accept": "text/event-stream",
    ...additionalHeaders,
  });

  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    let currentEvent: string | undefined;
    let currentData: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event: ")) {
        currentEvent = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        currentData.push(line.slice(6));
      } else if (line === "" && currentData.length > 0) {
        yield {
          event: currentEvent,
          data: currentData.join("\n"),
        };
        currentEvent = undefined;
        currentData = [];
      }
    }
  }
}

// ─── Proof-of-Work ────────────────────────────────────────────

/**
 * Cached worker used to solve PoW challenges. The DeepSeek client solves
 * PoW in a Web Worker that wraps a wasm-bindgen module (`37627.<hash>.js`)
 * which in turn drives `sha3_wasm_bg.<hash>.wasm` (the `DeepSeekHashV1`
 * algorithm). The worker self-initialises the wasm glue, so reusing the
 * site's worker bundle is the simplest correct path.
 *
 * Worker protocol:
 *   -> { type: "pow-challenge", challenge: PowChallenge }
 *   <- { type: "pow-answer", answer: { algorithm, challenge, salt, answer, signature } }
 *   <- { type: "pow-error", error: string }
 */
let _powWorker: Worker | null = null;
let _powWorkerUrl: string | null = null;

async function getPowWorker(): Promise<Worker> {
  if (_powWorker && _powWorkerUrl) {
    return _powWorker;
  }
  const code = await (await fetch(POW_WORKER_URL)).text();
  const blob = new Blob([code], { type: "text/javascript" });
  _powWorkerUrl = URL.createObjectURL(blob);
  _powWorker = new Worker(_powWorkerUrl);
  return _powWorker;
}

/**
 * Solve a DeepSeek PoW challenge using the official wasm-bindgen worker.
 *
 * Verified against live traffic (2026-06-27): for a challenge with
 * `difficulty: 144000` and known `answer: 39631`, this function returns
 * exactly `39631`.
 *
 * @returns the nonce (`answer`) that satisfies the challenge.
 */
export async function solvePow(challenge: PowChallenge): Promise<number> {
  const w = await getPowWorker();
  return new Promise((resolve, reject) => {
    const handler = (ev: MessageEvent) => {
      const d = ev.data;
      if (!d) return;
      if (d.type === "pow-answer") {
        w.removeEventListener("message", handler);
        resolve(d.answer.answer as number);
      } else if (d.type === "pow-error") {
        w.removeEventListener("message", handler);
        reject(new Error(`PoW solver error: ${d.error}`));
      }
    };
    w.addEventListener("message", handler);
    w.postMessage({
      type: "pow-challenge",
      challenge: {
        ...challenge,
        expireAt: challenge.expire_at,
        expireAfter: challenge.expire_after,
      },
    });
  });
}

/** Build the base64 `x-ds-pow-response` header value from a solved challenge. */
export async function buildPowHeader(challenge: PowChallenge): Promise<string> {
  const answer = await solvePow(challenge);
  const solution = {
    algorithm: challenge.algorithm,
    challenge: challenge.challenge,
    salt: challenge.salt,
    answer,
    signature: challenge.signature,
    target_path: challenge.target_path,
  };
  return Buffer.from(JSON.stringify(solution)).toString("base64");
}
