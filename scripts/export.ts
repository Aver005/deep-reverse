import { apiRequest, generateDeviceId, BASE_URL, getHeaders } from "./client";
import type { ExportAllResponse } from "../types";
import { writeFileSync } from "fs";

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

export async function downloadExportHistory(
  outputPath = "chat_history_export.zip"
): Promise<void> {
  const headers = getHeaders(config);
  const response = await fetch(`${BASE_URL}/api/v0/download_export_history`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(
      `Export download failed: ${response.status} ${response.statusText}`
    );
  }

  const buffer = await response.arrayBuffer();
  writeFileSync(outputPath, Buffer.from(buffer));
  console.log(`Exported chat history to: ${outputPath} (${buffer.byteLength} bytes)`);
}

export async function exportAll(): Promise<ExportAllResponse> {
  return apiRequest<ExportAllResponse>(
    config,
    "POST",
    "/api/v0/export_all"
  );
}

if (import.meta.main) {
  const command = process.argv[2];

  switch (command) {
    case "history": {
      const output = process.argv[3] || "chat_history_export.zip";
      await downloadExportHistory(output);
      break;
    }

    case "all": {
      const response = await exportAll();
      console.log("Export all response:", JSON.stringify(response, null, 2));
      break;
    }

    default:
      console.log(`
DeepSeek Data Export

Usage:
  bun run export.ts history [output-path]  Download chat history export
  bun run export.ts all                    Export all user data
      `);
  }
}
