import { apiRequest, generateDeviceId } from "./client";
import type {
  CreateShareResponse,
  CreateShareRequest,
  ShareListResponse,
  ShareContentResponse,
  DeleteShareResponse,
  ForkShareResponse,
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

export async function createShare(
  sessionId: string,
  messageIds: number[]
): Promise<CreateShareResponse> {
  const body: CreateShareRequest = {
    chat_session_id: sessionId,
    message_ids: messageIds,
  };
  return apiRequest<CreateShareResponse>(
    config,
    "POST",
    "/api/v0/share/create",
    body
  );
}

export async function listShares(
  count = 20
): Promise<ShareListResponse> {
  return apiRequest<ShareListResponse>(
    config,
    "GET",
    `/api/v0/share/list?count=${count}`
  );
}

export async function getShareContent(
  shareId: string
): Promise<ShareContentResponse> {
  return apiRequest<ShareContentResponse>(
    config,
    "GET",
    `/api/v0/share/content?share_id=${shareId}`
  );
}

export async function deleteShare(
  shareId: string
): Promise<DeleteShareResponse> {
  return apiRequest<DeleteShareResponse>(
    config,
    "POST",
    "/api/v0/share/delete",
    { share_id: shareId }
  );
}

export async function forkShare(
  shareId: string
): Promise<ForkShareResponse> {
  return apiRequest<ForkShareResponse>(
    config,
    "POST",
    "/api/v0/share/fork",
    { share_id: shareId }
  );
}

if (import.meta.main) {
  const command = process.argv[2];
  const arg1 = process.argv[3];
  const arg2 = process.argv[4];

  switch (command) {
    case "create": {
      if (!arg1) {
        console.error(
          "Usage: bun run share.ts create <session-id> [message-ids...]"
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

    case "list": {
      const count = arg1 ? Number(arg1) : 20;
      const response = await listShares(count);
      const shares = response.data.biz_data.shares;
      console.log(`\nFound ${shares.length} shares:\n`);
      for (const share of shares) {
        console.log(`  ${share.share_id}`);
        console.log(`    Hint: ${share.hint.slice(0, 80)}`);
        console.log(`    Session: ${share.chat_session_id}`);
        console.log(`    Created: ${new Date(share.created_at * 1000).toISOString()}`);
        console.log();
      }
      break;
    }

    case "get": {
      if (!arg1) {
        console.error("Usage: bun run share.ts get <share-id>");
        process.exit(1);
      }
      const response = await getShareContent(arg1);
      const data = response.data.biz_data;
      console.log(`\nTitle: ${data.title}`);
      console.log(`Model: ${data.model_type}`);
      console.log(`Messages: ${data.messages.length}`);
      for (const msg of data.messages) {
        const role = msg.role === "USER" ? "🧑" : "🤖";
        const content = msg.fragments?.[0]?.content ?? "";
        console.log(`\n${role} ${content.slice(0, 300)}`);
      }
      break;
    }

    case "delete": {
      if (!arg1) {
        console.error("Usage: bun run share.ts delete <share-id>");
        process.exit(1);
      }
      const response = await deleteShare(arg1);
      console.log("Deleted:", response);
      break;
    }

    case "fork": {
      if (!arg1) {
        console.error("Usage: bun run share.ts fork <share-id>");
        process.exit(1);
      }
      const response = await forkShare(arg1);
      const sessionId = response.data.biz_data.chat_session_id;
      console.log("Forked to session:", sessionId);
      break;
    }

    default:
      console.log(`
DeepSeek Share Manager

Usage:
  bun run share.ts create <sid> [msg-ids]  Create share link
  bun run share.ts list [count]            List shares
  bun run share.ts get <share-id>          View share content
  bun run share.ts delete <share-id>       Delete share
  bun run share.ts fork <share-id>         Fork shared chat
      `);
  }
}
