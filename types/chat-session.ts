import type {
  ApiResponse,
  ChatSessionId,
  MessageId,
  Timestamp,
  TitleType,
} from "./common";

export type ChatSessionStatus = "WIP" | "FINISHED";

export type ModelType = "default" | "expert" | "vision";

export type ConversationMode = "DEFAULT";

export interface ChatSession {
  id: ChatSessionId;
  seq_id: number;
  agent: string;
  model_type: ModelType;
  title: string | null;
  title_type: TitleType;
  version: number;
  current_message_id: MessageId | null;
  pinned: boolean;
  is_empty?: boolean;
  inserted_at: Timestamp;
  updated_at: Timestamp;
}

export interface CreateSessionResponseData {
  chat_session: ChatSession;
  ttl_seconds: number;
}

export type CreateSessionResponse = ApiResponse<CreateSessionResponseData>;

export interface FetchPageResponseData {
  chat_sessions: ChatSession[];
  has_more: boolean;
}

export type FetchPageResponse = ApiResponse<FetchPageResponseData>;

export interface UpdateTitleRequest {
  chat_session_id: ChatSessionId;
  title: string;
}

export type UpdateTitleResponse = ApiResponse<string>;

export interface UpdatePinnedRequest {
  chat_session_id: ChatSessionId;
  pinned: boolean;
}

export type UpdatePinnedResponse = ApiResponse<string>;

export interface DeleteSessionRequest {
  chat_session_id: ChatSessionId;
}

export type DeleteSessionResponse = ApiResponse<string>;
