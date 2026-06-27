import { apiRequest, generateDeviceId } from "./client";
import type {
  CreateSessionResponse,
  FetchPageResponse,
  UpdateTitleResponse,
  UpdatePinnedResponse,
  CreateShareResponse,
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

export async function createSession(): Promise<CreateSessionResponse> {
  return apiRequest<CreateSessionResponse>(
    config,
    "POST",
    "/api/v0/chat_session/create",
    {}
  );
}

export async function deleteAllSessions(): Promise<unknown> {
  return apiRequest(config, "POST", "/api/v0/chat_session/delete_all");
}

export async function listSessions(pinned?: boolean): Promise<FetchPageResponse> {
  const query = pinned !== undefined ? `?lte_cursor.pinned=${pinned}` : "";
  return apiRequest<FetchPageResponse>(
    config,
    "GET",
    `/api/v0/chat_session/fetch_page${query}`
  );
}

export async function renameSession(
  sessionId: string,
  title: string
): Promise<UpdateTitleResponse> {
  return apiRequest<UpdateTitleResponse>(
    config,
    "POST",
    "/api/v0/chat_session/update_title",
    { chat_session_id: sessionId, title }
  );
}

export async function pinSession(
  sessionId: string,
  pinned: boolean
): Promise<UpdatePinnedResponse> {
  return apiRequest<UpdatePinnedResponse>(
    config,
    "POST",
    "/api/v0/chat_session/update_pinned",
    { chat_session_id: sessionId, pinned }
  );
}

export async function deleteSession(
  sessionId: string
): Promise<unknown> {
  return apiRequest(
    config,
    "POST",
    "/api/v0/chat_session/delete",
    { chat_session_id: sessionId }
  );
}

export async function createShare(
  sessionId: string,
  messageIds: number[]
): Promise<CreateShareResponse> {
  return apiRequest<CreateShareResponse>(
    config,
    "POST",
    "/api/v0/share/create",
    { chat_session_id: sessionId, message_ids: messageIds }
  );
}

// CLI
if (import.meta.main) {
  const command = process.argv[2];
  const arg1 = process.argv[3];
  const arg2 = process.argv[4];

  switch (command) {
    case "create": {
      const response = await createSession();
      const session = response.data.biz_data.chat_session;
      console.log("Created session:", session.id);
      console.log("TTL:", response.data.biz_data.ttl_seconds, "seconds");
      break;
    }

    case "list": {
      const response = await listSessions();
      const sessions = response.data.biz_data.chat_sessions;
      console.log(`\nFound ${sessions.length} sessions:\n`);
      for (const session of sessions) {
        console.log(`  ${session.pinned ? "[PINNED] " : ""}${session.title || "(untitled)"}`);
        console.log(`    ID: ${session.id}`);
        console.log(`    Model: ${session.model_type}`);
        console.log(`    Messages: ${session.current_message_id || 0}`);
        console.log();
      }
      break;
    }

    case "rename": {
      if (!arg1 || !arg2) {
        console.error("Usage: bun run sessions.ts rename <session-id> <new-title>");
        process.exit(1);
      }
      const response = await renameSession(arg1, arg2);
      console.log("Renamed:", response.data.biz_data);
      break;
    }

    case "pin": {
      if (!arg1) {
        console.error("Usage: bun run sessions.ts pin <session-id>");
        process.exit(1);
      }
      const response = await pinSession(arg1, true);
      console.log("Pinned:", response.data.biz_data);
      break;
    }

    case "unpin": {
      if (!arg1) {
        console.error("Usage: bun run sessions.ts unpin <session-id>");
        process.exit(1);
      }
      const response = await pinSession(arg1, false);
      console.log("Unpinned:", response.data.biz_data);
      break;
    }

    case "share": {
      if (!arg1) {
        console.error(
          "Usage: bun run sessions.ts share <session-id> [message-ids...]"
        );
        process.exit(1);
      }
      const messageIds = (arg2 || "")
        .split(",")
        .map(Number)
        .filter((n) => !isNaN(n));
      const response = await createShare(arg1, messageIds);
      const shareId = response.data.biz_data.share_id;
      console.log("Share URL:", `https://chat.deepseek.com/share/${shareId}`);
      break;
    }

    case "delete": {
      if (!arg1) {
        console.error("Usage: bun run sessions.ts delete <session-id>");
        process.exit(1);
      }
      await deleteSession(arg1);
      console.log("Deleted session:", arg1);
      break;
    }

    case "delete-all": {
      console.warn("Are you sure? This will delete ALL sessions! (ctrl+c to cancel)");
      await new Promise((r) => setTimeout(r, 3000));
      await deleteAllSessions();
      console.log("All sessions deleted");
      break;
    }

    default:
      console.log(`
DeepSeek Session Manager

Usage:
  bun run sessions.ts create              Create a new session
  bun run sessions.ts list                List all sessions
  bun run sessions.ts rename <id> <title> Rename a session
  bun run sessions.ts pin <id>            Pin a session
  bun run sessions.ts unpin <id>          Unpin a session
  bun run sessions.ts share <id> [msg-ids] Create share link
  bun run sessions.ts delete <id>         Delete a session
  bun run sessions.ts delete-all          Delete ALL sessions
      `);
  }
}
