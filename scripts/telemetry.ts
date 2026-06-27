import { apiRequest, generateDeviceId } from "./client";
import type {
  ClientSpanResponse,
  WechatJsSdkSignatureRequest,
  WechatJsSdkSignatureResponse,
  SettingsReportRequest,
  SettingsReportResponse,
} from "../types";

const TOKEN = process.env.DEEPSEEK_TOKEN || "";
const DEVICE_ID = process.env.DEEPSEEK_DEVICE_ID || "";

if (!TOKEN) {
  console.error("Please run `bun run login` first or set DEEPSEEK_TOKEN");
  process.exit(1);
}

const config = {
  token: TOKEN,
  deviceId: DEVICE_ID || generateDeviceId(),
};

export async function reportClientSpan(
  span: Record<string, unknown>
): Promise<ClientSpanResponse> {
  return apiRequest<ClientSpanResponse>(
    config,
    "POST",
    "/api/v0/client/span",
    span
  );
}

export async function getWechatJsSdkSignature(
  url: string
): Promise<WechatJsSdkSignatureResponse> {
  const body: WechatJsSdkSignatureRequest = { url };
  return apiRequest<WechatJsSdkSignatureResponse>(
    config,
    "POST",
    "/api/v0/client/wechat_js_sdk_signature",
    body
  );
}

export async function reportSettings(
  settingsIds: number[],
  ssoId: string
): Promise<SettingsReportResponse> {
  const body: SettingsReportRequest = {
    settings_ids: settingsIds,
    did: DEVICE_ID || generateDeviceId(),
    sso_id: ssoId,
  };
  return apiRequest<SettingsReportResponse>(
    config,
    "POST",
    "/api/v0/client/settings/report",
    body
  );
}

if (import.meta.main) {
  const command = process.argv[2];

  switch (command) {
    case "span": {
      const spanData = process.argv[3]
        ? JSON.parse(process.argv[3])
        : { event: "cli-test", timestamp: Date.now() };
      const response = await reportClientSpan(spanData);
      console.log("Span reported:", response);
      break;
    }

    case "wechat-signature": {
      const url = process.argv[3];
      if (!url) {
        console.error("Usage: bun run telemetry.ts wechat-signature <url>");
        process.exit(1);
      }
      const response = await getWechatJsSdkSignature(url);
      console.log("Signature:", JSON.stringify(response.data.biz_data, null, 2));
      break;
    }

    default:
      console.log(`
DeepSeek Telemetry

Usage:
  bun run telemetry.ts span [json-body]           Report client span
  bun run telemetry.ts wechat-signature <url>     Get WeChat JSSDK signature
      `);
  }
}
