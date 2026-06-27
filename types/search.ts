import type { ApiResponse, ChatSessionId } from "./common";

/**
 * Conversation search index. The `main` settings expose a
 * `conversation_search_enabled` flag (observed `false`), so these endpoints
 * may be gated / not yet rolled out.
 */

export interface IndexPrepareRequest {
  chat_session_id?: ChatSessionId;
}

export type IndexPrepareResponse = ApiResponse<string>;

export interface IndexQueryRequest {
  query: string;
  limit?: number;
}

export interface IndexQueryHit {
  chat_session_id: ChatSessionId;
  message_id: number;
  /** Matched snippet. */
  snippet: string;
  score?: number;
}

export interface IndexQueryResponseData {
  hits: IndexQueryHit[];
  has_more: boolean;
}

export type IndexQueryResponse = ApiResponse<IndexQueryResponseData>;
