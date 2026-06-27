import { apiRequest, generateDeviceId, buildPowHeader } from "./client";
import type {
  HistoryMessagesResponse,
  MessageFeedbackRequest,
  MessageFeedbackResponse,
  EditMessageRequest,
  RegenerateRequest,
  ContinueRequest,
  StopStreamRequest,
  ResumeStreamRequest,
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

export async function getHistoryMessages(
  sessionId: string
): Promise<HistoryMessagesResponse> {
  return apiRequest<HistoryMessagesResponse>(
    config,
    "GET",
    `/api/v0/chat/history_messages?chat_session_id=${sessionId}`
  );
}

export async function sendFeedback(
  sessionId: string,
  messageId: number,
  feedback: "like" | "dislike"
): Promise<MessageFeedbackResponse> {
  const body: MessageFeedbackRequest = {
    chat_session_id: sessionId,
    message_id: messageId,
    feedback,
  };
  return apiRequest<MessageFeedbackResponse>(
    config,
    "POST",
    "/api/v0/chat/message_feedback",
    body
  );
}

export async function editMessage(
  sessionId: string,
  messageId: number,
  prompt: string,
  options?: {
    refFileIds?: string[];
    thinkingEnabled?: boolean;
    searchEnabled?: boolean;
  }
): Promise<void> {
  const powResponse = await apiRequest<PowChallengeResponse>(
    config,
    "POST",
    "/api/v0/chat/create_pow_challenge",
    { target_path: "/api/v0/chat/completion" }
  );
  const powHeader = await buildPowHeader(powResponse.data.biz_data.challenge);

  const body: EditMessageRequest = {
    chat_session_id: sessionId,
    message_id: messageId,
    prompt,
    ref_file_ids: options?.refFileIds ?? [],
    thinking_enabled: options?.thinkingEnabled ?? false,
    search_enabled: options?.searchEnabled ?? true,
  };

  const headers = { "x-ds-pow-response": powHeader };
  await apiRequest(config, "POST", "/api/v0/chat/edit_message", body, headers);
}

export async function regenerateResponse(
  sessionId: string,
  parentMessageId: number,
  options?: {
    modelType?: "default" | "expert" | "vision";
    thinkingEnabled?: boolean;
    searchEnabled?: boolean;
    refFileIds?: string[];
  }
): Promise<void> {
  const powResponse = await apiRequest<PowChallengeResponse>(
    config,
    "POST",
    "/api/v0/chat/create_pow_challenge",
    { target_path: "/api/v0/chat/completion" }
  );
  const powHeader = await buildPowHeader(powResponse.data.biz_data.challenge);

  const body: RegenerateRequest = {
    chat_session_id: sessionId,
    parent_message_id: parentMessageId,
    model_type: options?.modelType ?? null,
    thinking_enabled: options?.thinkingEnabled ?? false,
    search_enabled: options?.searchEnabled ?? true,
    ref_file_ids: options?.refFileIds ?? [],
  };

  const headers = { "x-ds-pow-response": powHeader };
  await apiRequest(config, "POST", "/api/v0/chat/regenerate", body, headers);
}

export async function continueResponse(
  sessionId: string,
  responseMessageId: number
): Promise<void> {
  const body: ContinueRequest = {
    chat_session_id: sessionId,
    response_message_id: responseMessageId,
  };
  await apiRequest(config, "POST", "/api/v0/chat/continue", body);
}

export async function stopStream(
  sessionId: string,
  responseMessageId: number
): Promise<void> {
  const body: StopStreamRequest = {
    chat_session_id: sessionId,
    response_message_id: responseMessageId,
  };
  await apiRequest(config, "POST", "/api/v0/chat/stop_stream", body);
}

export async function resumeStream(
  sessionId: string,
  responseMessageId: number
): Promise<void> {
  const body: ResumeStreamRequest = {
    chat_session_id: sessionId,
    response_message_id: responseMessageId,
  };
  await apiRequest(config, "POST", "/api/v0/chat/resume_stream", body);
}

if (import.meta.main) {
  const command = process.argv[2];
  const arg1 = process.argv[3];
  const arg2 = process.argv[4];
  const arg3 = process.argv[5];

  switch (command) {
    case "history": {
      if (!arg1) {
        console.error("Usage: bun run messages.ts history <session-id>");
        process.exit(1);
      }
      const response = await getHistoryMessages(arg1);
      const messages = response.data.biz_data.chat_messages;
      console.log(`\nFound ${messages.length} messages:`);
      for (const msg of messages) {
        const role = msg.role === "USER" ? "🧑" : "🤖";
        const fragment = msg.fragments?.[0];
        const preview = fragment
          ? fragment.content.slice(0, 120)
          : "(no content)";
        console.log(`\n${role} [${msg.message_id}] ${preview}...`);
        if (msg.feedback) console.log(`  Feedback: ${msg.feedback}`);
        if (msg.accumulated_token_usage)
          console.log(`  Tokens: ${msg.accumulated_token_usage}`);
      }
      break;
    }

    case "feedback": {
      if (!arg1 || !arg2 || !arg3) {
        console.error(
          "Usage: bun run messages.ts feedback <session-id> <message-id> <like|dislike>"
        );
        process.exit(1);
      }
      const response = await sendFeedback(arg1, Number(arg2), arg3 as "like" | "dislike");
      console.log("Feedback sent:", response);
      break;
    }

    default:
      console.log(`
DeepSeek Message Actions

Usage:
  bun run messages.ts history <session-id>       Show message history
  bun run messages.ts feedback <sid> <mid> <fb>  Like/dislike a message
      `);
  }
}
