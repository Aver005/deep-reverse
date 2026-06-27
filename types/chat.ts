import type {
  ApiResponse,
  ChatSessionId,
  FileId,
  FragmentType,
  MessageId,
  MessageStatus,
  Timestamp,
} from "./common";
import type {
  ChatSession,
  ConversationMode,
  ModelType,
} from "./chat-session";

export type MessageRole = "USER" | "ASSISTANT";

export type FeedbackType = "like" | "dislike";

export interface MessageReference {
  url?: string;
  title?: string;
  content?: string;
}

export interface Fragment {
  id: number;
  type: FragmentType;
  content: string;
  /** Only present on THINK fragments; null while thinking, set once done. */
  elapsed_secs: number | null;
  /** URL citations; present on RESPONSE fragments when search was used. */
  references: MessageReference[];
  stage_id: number;
}

export interface Message {
  message_id: MessageId;
  parent_id: MessageId | null;
  model: string;
  role: MessageRole;
  thinking_enabled: boolean;
  ban_edit: boolean;
  ban_regenerate: boolean;
  status: MessageStatus;
  incomplete_message: string | null;
  accumulated_token_usage: number;
  feedback: FeedbackType | null;
  inserted_at: Timestamp;
  search_enabled: boolean;
  fragments: Fragment[];
  conversation_mode: ConversationMode;
  has_pending_fragment: boolean;
  auto_continue: boolean;
  search_triggered: boolean;
}

export interface HistoryMessagesResponseData {
  chat_session: ChatSession;
  chat_messages: Message[];
  cache_control: "REPLACE" | "APPEND" | "PREPEND";
  cache_reset_at: Timestamp;
}

export type HistoryMessagesResponse = ApiResponse<HistoryMessagesResponseData>;

export interface CompletionRequest {
  chat_session_id: ChatSessionId;
  parent_message_id: MessageId | null;
  model_type: ModelType | null;
  prompt: string;
  ref_file_ids: FileId[];
  thinking_enabled: boolean;
  search_enabled: boolean;
  /**
   * Disambiguates the completion action. Observed values:
   *  - `null`        – normal new message
   *  - `"regenerate"` – regenerate the last assistant response
   *  - `"edit"`      – edit a previously sent user message
   *  - `"continue"`  – continue an incomplete/truncated response
   */
  action: CompletionAction | null;
  preempt: boolean;
}

export type CompletionAction = "regenerate" | "edit" | "continue" | null;

// ─── SSE events ───────────────────────────────────────────────

export interface CompletionReadyEvent {
  request_message_id: MessageId;
  response_message_id: MessageId;
  model_type: ModelType;
}

export interface CompletionUpdateSessionEvent {
  updated_at: Timestamp;
}

export interface CompletionResponseEvent {
  /** Always wrapped as `{ v: { response: Message } }` on the wire. */
  response: Message;
}

export interface CompletionContentAppendEvent {
  /** Path, e.g. `"response/fragments/-1/content"`. */
  p: string;
  o: "APPEND";
  v: string;
}

/**
 * Bare-token delta: subsequent streamed tokens are sent as `{"v":"<token>"}`
 * without `p`/`o`, continuing the last append target.
 */
export interface CompletionTokenDeltaEvent {
  v: string;
}

export interface CompletionFragmentAppendEvent {
  p: "response/fragments";
  o: "APPEND";
  v: Fragment[];
}

export interface CompletionFieldSetEvent {
  /** Path, e.g. `"response/fragments/-1/elapsed_secs"` or `"response/status"`. */
  p: string;
  o: "SET";
  v: unknown;
}

export interface CompletionBatchEvent {
  p: string;
  o: "BATCH";
  v: Array<{ p: string; v: unknown }>;
}

export interface CompletionTitleEvent {
  content: string;
}

export interface CompletionCloseEvent {
  click_behavior: "none" | string;
  auto_resume: boolean;
}

export type SSEEvent =
  | { event: "ready"; data: CompletionReadyEvent }
  | { event: "update_session"; data: CompletionUpdateSessionEvent }
  | { event: "title"; data: CompletionTitleEvent }
  | { event: "close"; data: CompletionCloseEvent }
  | {
      event: undefined;
      data:
        | CompletionResponseEvent
        | CompletionContentAppendEvent
        | CompletionTokenDeltaEvent
        | CompletionFragmentAppendEvent
        | CompletionFieldSetEvent
        | CompletionBatchEvent;
    };

// ─── Message actions ──────────────────────────────────────────

export interface MessageFeedbackRequest {
  chat_session_id: ChatSessionId;
  message_id: MessageId;
  feedback: FeedbackType;
}

export type MessageFeedbackResponse = ApiResponse<string>;

export interface StopStreamRequest {
  chat_session_id: ChatSessionId;
  response_message_id: MessageId;
}

export interface ResumeStreamRequest {
  chat_session_id: ChatSessionId;
  response_message_id: MessageId;
}

export interface RegenerateRequest {
  chat_session_id: ChatSessionId;
  parent_message_id: MessageId;
  model_type: ModelType | null;
  thinking_enabled: boolean;
  search_enabled: boolean;
  ref_file_ids: FileId[];
}

export interface ContinueRequest {
  chat_session_id: ChatSessionId;
  response_message_id: MessageId;
}

export interface EditMessageRequest {
  chat_session_id: ChatSessionId;
  message_id: MessageId;
  prompt: string;
  ref_file_ids: FileId[];
  thinking_enabled: boolean;
  search_enabled: boolean;
}

// ─── Proof of Work ────────────────────────────────────────────

export interface PowChallengeRequest {
  target_path: string;
}

export interface PowChallenge {
  algorithm: "DeepSeekHashV1";
  challenge: string;
  salt: string;
  signature: string;
  difficulty: number;
  expire_at: number;
  expire_after: number;
  target_path: string;
}

export interface PowChallengeResponseData {
  challenge: PowChallenge;
}

export type PowChallengeResponse = ApiResponse<PowChallengeResponseData>;

/**
 * Solution payload, base64-encoded JSON, sent in the `x-ds-pow-response`
 * header. `answer` is the nonce that satisfies the challenge.
 */
export interface PowResponse {
  algorithm: "DeepSeekHashV1";
  challenge: string;
  salt: string;
  answer: number;
  signature: string;
  target_path: string;
}
