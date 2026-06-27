import { apiRequest, generateDeviceId } from "./client";
import type {
  IndexPrepareResponse,
  IndexQueryRequest,
  IndexQueryResponse,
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

export async function prepareIndex(
  sessionId?: string
): Promise<IndexPrepareResponse> {
  return apiRequest<IndexPrepareResponse>(
    config,
    "POST",
    "/api/v0/index/prepare",
    sessionId ? { chat_session_id: sessionId } : {}
  );
}

export async function queryIndex(
  query: string,
  limit = 10
): Promise<IndexQueryResponse> {
  const body: IndexQueryRequest = { query, limit };
  return apiRequest<IndexQueryResponse>(
    config,
    "POST",
    "/api/v0/index/query",
    body
  );
}

if (import.meta.main) {
  const command = process.argv[2];
  const arg1 = process.argv[3];

  switch (command) {
    case "prepare": {
      const response = await prepareIndex(arg1 || undefined);
      console.log("Index prepared:", response);
      break;
    }

    case "query": {
      if (!arg1) {
        console.error("Usage: bun run search.ts query <search-term> [limit]");
        process.exit(1);
      }
      const limit = process.argv[4] ? Number(process.argv[4]) : 10;
      const response = await queryIndex(arg1, limit);
      const hits = response.data.biz_data.hits;
      console.log(`\nFound ${hits.length} results:\n`);
      for (const hit of hits) {
        console.log(`  Session: ${hit.chat_session_id}`);
        console.log(`  Message: ${hit.message_id}`);
        console.log(`  Snippet: ${hit.snippet.slice(0, 200)}`);
        if (hit.score !== undefined) console.log(`  Score: ${hit.score}`);
        console.log();
      }
      break;
    }

    default:
      console.log(`
DeepSeek Conversation Search

Usage:
  bun run search.ts prepare [session-id]    Prepare search index
  bun run search.ts query <term> [limit]    Search conversations
      `);
  }
}
