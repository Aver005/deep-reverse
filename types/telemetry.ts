import type { ApiResponse, DeviceId, UserId } from "./common";

// ─── client/span ──────────────────────────────────────────────

/**
 * Client-side APM/tracing span. `POST /api/v0/client/span`.
 * Body shape is opaque (sent by the browser's telemetry SDK); left as a
 * loose record so callers can forward whatever the client emits.
 */
export type ClientSpanRequest = Record<string, unknown>;

export type ClientSpanResponse = ApiResponse<string>;

// ─── client/wechat_js_sdk_signature ───────────────────────────

export interface WechatJsSdkSignatureRequest {
  url: string;
}

export interface WechatJsSdkSignatureData {
  signature: string;
  timestamp: number;
  noncestr: string;
  appid: string;
}

export type WechatJsSdkSignatureResponse = ApiResponse<WechatJsSdkSignatureData>;

// ─── feature flags (hif-*) ────────────────────────────────────

/**
 * Feature-flag queries. Two hosts are queried on page load:
 *   - `https://hif-leim.deepseek.com/query`
 *   - `https://hif-dliq.deepseek.com/query`
 * Responses are opaque encrypted blobs; the client also echoes the last
 * blob back to the server via the `x-hif-leim` / `x-hif-dliq` request
 * headers on subsequent API calls.
 */
export interface FeatureFlagResponse {
  /** Encrypted flag payload; decoded client-side only. */
  value: string;
}

// ─── export ───────────────────────────────────────────────────

/**
 * `GET /api/v0/download_export_history` – downloads a chat history export
 * (binary file, content-type varies). Not JSON.
 */

/**
 * `POST /api/v0/export_all` – exports all user data. Returns a job
 * reference or empty `biz_data`; exact shape unverified.
 */
export type ExportAllResponse = ApiResponse<string>;
