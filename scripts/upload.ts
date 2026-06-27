import { apiRequest, generateDeviceId, buildPowHeader } from "./client";
import type { UploadFileResponse, FetchFilesResponse, PowChallengeResponse } from "../types";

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

export async function uploadFile(filePath: string): Promise<UploadFileResponse> {
  const file = Bun.file(filePath);
  const fileName = filePath.split(/[/\\]/).pop() || "unknown";

  console.log(`Uploading ${fileName} (${file.size} bytes)...`);

  // PoW challenge is required for /file/upload_file (confirmed in live traffic:
  // create_pow_challenge is called with target_path "/api/v0/file/upload_file").
  console.log("Getting POW challenge for upload...");
  const powResponse = await apiRequest<PowChallengeResponse>(
    config,
    "POST",
    "/api/v0/chat/create_pow_challenge",
    { target_path: "/api/v0/file/upload_file" }
  );
  const powHeader = await buildPowHeader(powResponse.data.biz_data.challenge);

  const formData = new FormData();
  formData.append("file", file, fileName);

  // NOTE: do NOT set content-type manually – the browser/bun sets the
  // multipart boundary. Extra headers: x-file-size, x-ds-pow-response,
  // x-thinking-enabled, x-model-type (observed in live traffic).
  const headers = {
    "authorization": `Bearer ${TOKEN}`,
    "x-client-locale": "en",
    "x-client-bundle-id": "com.deepseek.chat",
    "x-client-timezone-offset": (
      new Date().getTimezoneOffset() * -60
    ).toString(),
    "x-app-version": "2.0.0",
    "x-client-version": "2.0.0",
    "x-client-platform": "web",
    "x-file-size": file.size.toString(),
    "x-ds-pow-response": powHeader,
    "x-thinking-enabled": "0",
    "x-model-type": "default",
  };

  const response = await fetch(
    "https://chat.deepseek.com/api/v0/file/upload_file",
    {
      method: "POST",
      headers,
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
  }

  const result = (await response.json()) as UploadFileResponse;
  console.log("Upload response:", JSON.stringify(result.data.biz_data, null, 2));

  return result;
}

export async function waitForFileReady(
  fileId: string,
  maxAttempts = 30,
  intervalMs = 1000
): Promise<FetchFilesResponse> {
  console.log(`Waiting for file ${fileId} to be ready...`);

  for (let i = 0; i < maxAttempts; i++) {
    const response = await apiRequest<FetchFilesResponse>(
      config,
      "GET",
      `/api/v0/file/fetch_files?file_ids=${fileId}`
    );

    const file = response.data.biz_data.files[0];
    if (file?.status === "SUCCESS") {
      console.log("File ready! Token usage:", file.token_usage);
      return response;
    }

    console.log(`  Status: ${file?.status || "not found"}...`);
    await Bun.sleep(intervalMs);
  }

  throw new Error("File processing timed out");
}

// CLI
if (import.meta.main) {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: bun run upload.ts <file-path>");
    process.exit(1);
  }

  const uploadResult = await uploadFile(filePath);
  const fileId = uploadResult.data.biz_data.id;

  const readyResult = await waitForFileReady(fileId);
  const file = readyResult.data.biz_data.files[0];

  console.log("\n=== File Ready ===");
  console.log("File ID:", file.id);
  console.log("Token usage:", file.token_usage);
  console.log("Signed path:", file.signed_path);
  console.log("\nUse this file_id in chat:");
  console.log(`  fileIds: ["${file.id}"]`);
}
