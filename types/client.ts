import type { BearerToken, DeviceId } from "./common";

export interface DeepSeekHeaders {
  "authorization": BearerToken;
  "x-client-locale": string;
  "x-client-bundle-id": string;
  "x-client-timezone-offset": number;
  "x-app-version": string;
  "x-client-version": string;
  "x-client-platform": string;
  "x-ds-pow-response"?: string;
  "content-type"?: string;
  "referer"?: string;
  "user-agent"?: string;
}

export interface DeviceInfo {
  device_id: DeviceId;
  bundle_id: string;
  platform: string;
  app_version: string;
  client_version: string;
  timezone_offset: number;
  locale: string;
}

export const DEFAULT_DEVICE_INFO: DeviceInfo = {
  device_id: "",
  bundle_id: "com.deepseek.chat",
  platform: "web",
  app_version: "2.0.0",
  client_version: "2.0.0",
  timezone_offset: new Date().getTimezoneOffset() * -60,
  locale: "en",
};

export interface DeepSeekClientConfig {
  token?: BearerToken;
  deviceId?: DeviceId;
  baseUrl?: string;
  deviceInfo?: Partial<DeviceInfo>;
}
