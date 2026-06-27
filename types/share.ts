import type {
  ApiResponse,
  ChatSessionId,
  MessageId,
  ShareId,
  Timestamp,
} from "./common";
import type { ModelType } from "./chat-session";
import type { Message } from "./chat";

// ─── create ───────────────────────────────────────────────────

export interface CreateShareRequest {
  chat_session_id: ChatSessionId;
  /** Message IDs to include in the shared conversation. */
  message_ids: MessageId[];
}

export interface CreateShareResponseData {
  share_id: ShareId;
}

export type CreateShareResponse = ApiResponse<CreateShareResponseData>;

// ─── list ─────────────────────────────────────────────────────

export interface ShareListQueryParams {
  /** Page size. Required – the server rejects the request without it. */
  count: number;
}

export interface ShareSummary {
  share_id: ShareId;
  /** First user message, used as a preview hint. */
  hint: string;
  created_at: Timestamp;
  chat_session_id: ChatSessionId;
}

export interface ShareListResponseData {
  shares: ShareSummary[];
  has_more: boolean;
}

export type ShareListResponse = ApiResponse<ShareListResponseData>;

// ─── content ──────────────────────────────────────────────────

export interface ShareContentQueryParams {
  share_id: ShareId;
}

export interface SharedMessage extends Message {}

export interface ShareContentResponseData {
  title: string;
  messages: SharedMessage[];
  model_type: ModelType;
}

export type ShareContentResponse = ApiResponse<ShareContentResponseData>;

// ─── delete ───────────────────────────────────────────────────

export interface DeleteShareRequest {
  share_id: ShareId;
}

export type DeleteShareResponse = ApiResponse<string>;

// ─── fork ─────────────────────────────────────────────────────

export interface ForkShareRequest {
  share_id: ShareId;
}

export interface ForkShareResponseData {
  chat_session_id: ChatSessionId;
}

export type ForkShareResponse = ApiResponse<ForkShareResponseData>;
