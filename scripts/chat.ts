import { apiRequest, generateDeviceId, buildPowHeader } from "./client";
import type {
  CreateSessionResponse,
  PowChallengeResponse,
  CompletionRequest,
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

interface ChatOptions {
  prompt: string;
  modelType?: "default" | "expert" | "vision";
  thinkingEnabled?: boolean;
  searchEnabled?: boolean;
  fileIds?: string[];
  sessionId?: string;
  parentId?: number | null;
}

export async function chat(options: ChatOptions) {
  const {
    prompt,
    modelType = "default",
    thinkingEnabled = false,
    searchEnabled = true,
    fileIds = [],
    sessionId: providedSessionId,
    parentId = null,
  } = options;

  // Create or use existing session
  let sessionId = providedSessionId;
  if (!sessionId) {
    console.log("Creating new session...");
    const sessionResponse = await apiRequest<CreateSessionResponse>(
      config,
      "POST",
      "/api/v0/chat_session/create",
      {}
    );
    sessionId = sessionResponse.data.biz_data.chat_session.id;
    console.log("Session ID:", sessionId);
  }

  // Get POW challenge
  console.log("Getting POW challenge...");
  const powResponse = await apiRequest<PowChallengeResponse>(
    config,
    "POST",
    "/api/v0/chat/create_pow_challenge",
    { target_path: "/api/v0/chat/completion" }
  );

  const challenge = powResponse.data.biz_data.challenge;
  console.log("Solving POW challenge via wasm worker...");
  const powHeader = await buildPowHeader(challenge);

  // Send completion request
  console.log("\nSending message...");
  console.log("Prompt:", prompt);
  console.log("---");

  const completionRequest: CompletionRequest = {
    chat_session_id: sessionId,
    parent_message_id: parentId,
    model_type: modelType,
    prompt,
    ref_file_ids: fileIds,
    thinking_enabled: thinkingEnabled,
    search_enabled: searchEnabled,
    action: null,
    preempt: false,
  };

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
    "x-ds-pow-response": powHeader,
    "content-type": "application/json",
    "accept": "text/event-stream",
    "referer": `https://chat.deepseek.com/a/chat/s/${sessionId}`,
  };

  const response = await fetch(
    "https://chat.deepseek.com/api/v0/chat/completion",
    {
      method: "POST",
      headers,
      body: JSON.stringify(completionRequest),
    }
  );

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";
  let responseMessageId: number | null = null;
  let requestMessageId: number | null = null;
  let currentFragmentType = "RESPONSE";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        try {
          const parsed = JSON.parse(data);

          // Ready event
          if (parsed.request_message_id !== undefined) {
            requestMessageId = parsed.request_message_id;
            responseMessageId = parsed.response_message_id;
            console.log(
              `\n[Ready] Request: ${requestMessageId}, Response: ${responseMessageId}`
            );
          }
          // Response object
          else if (parsed.v?.response) {
            const resp = parsed.v.response;
            if (resp.status === "FINISHED") {
              console.log("\n[Finished]");
            }
          }
          // Content append (first token in a fragment carries p + o)
          else if (
            parsed.p === "response/fragments/-1/content" &&
            parsed.o === "APPEND"
          ) {
            process.stdout.write(parsed.v);
          }
          // Bare token delta (subsequent tokens: just { v })
          else if (parsed.v && typeof parsed.v === "string" && !parsed.p) {
            process.stdout.write(parsed.v);
          }
          // Fragment type detection
          else if (
            parsed.p === "response/fragments" &&
            parsed.o === "APPEND"
          ) {
            const fragment = parsed.v?.[0];
            if (fragment?.type === "THINK") {
              currentFragmentType = "THINK";
              process.stdout.write("\n[Thinking] ");
            } else if (fragment?.type === "RESPONSE") {
              if (currentFragmentType === "THINK") {
                process.stdout.write("\n\n[Response] ");
              }
              currentFragmentType = "RESPONSE";
            }
          }
          // Elapsed time for thinking
          else if (
            parsed.p === "response/fragments/-1/elapsed_secs" &&
            parsed.o === "SET"
          ) {
            console.log(`\n(${parsed.v.toFixed(1)}s)`);
          }
          // Title
          else if (parsed.content) {
            console.log("\n[Title]", parsed.content);
          }
        } catch {
          // Ignore parse errors for incomplete JSON
        }
      }
    }
  }

  console.log("\n");

  return {
    sessionId,
    requestMessageId,
    responseMessageId,
  };
}

// CLI
if (import.meta.main) {
  const prompt = process.argv[2] || "Hello, how are you?";
  const modelType = (process.argv[3] || "default") as
    | "default"
    | "expert"
    | "vision";

  chat({ prompt, modelType }).catch(console.error);
}
