// ============================================================
// DeepSeek Chat API — Complete TypeScript Type Definitions
// Auto-generated from network traffic analysis
// ============================================================

// ─── API Envelope ────────────────────────────────────────────

export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: BizEnvelope<T>;
}

export interface BizEnvelope<T> {
  biz_code: number;
  biz_msg: string;
  biz_data: T;
}

// ─── Common Headers ──────────────────────────────────────────

export interface CommonRequestHeaders {
  'authorization'?: string;          // Bearer <token>
  'x-client-locale': string;         // e.g. "ru"
  'x-client-platform': 'web';
  'x-client-bundle-id': 'com.deepseek.chat';
  'x-app-version': string;           // "2.0.0"
  'x-client-version': string;        // "2.0.0"
  'x-client-timezone-offset': number;
  'x-ds-pow-response'?: string;      // base64-encoded PoW solution
  'x-thinking-enabled'?: '0' | '1';
  'x-model-type'?: ModelType;
  'x-file-size'?: number;
  'content-type'?: string;
}

// ─── Models ──────────────────────────────────────────────────

export type ModelType = 'default' | 'expert' | 'vision';

export type MessageRole = 'USER' | 'ASSISTANT';

export type MessageStatus = 'WIP' | 'FINISHED' | 'FAILED' | 'CANCELLED';

export type FragmentType = 'REQUEST' | 'RESPONSE' | 'THINKING';

export type FeedbackType = 'like' | 'dislike';

export type TitleType = 'SYSTEM' | 'MANUAL' | 'WIP';

export type CacheControl = 'REPLACE' | 'APPEND' | 'PREPEND';

export type FileStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type ModelKind = 'NORMAL';

export type ConversationMode = 'DEFAULT';

// ─── User & Auth ─────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  mobile: string;
  password: string;
  area_code: string;
  device_id: string;
  os: 'web';
}

export interface LoginResponse {
  code: number;
  msg: string;
  user: User;
}

export interface User {
  id: string;
  token: string;
  email: string;
  mobile_number: string;
  area_code: string;
  status: number;
  id_profile: null | string;
  id_profiles: string[];
  chat: UserChatSettings;
  has_legacy_chat_history: boolean;
  need_birthday: boolean;
}

export interface UserChatSettings {
  is_muted: 0 | 1;
  mute_until: null | number;
}

// ─── Chat Session ────────────────────────────────────────────

export interface ChatSession {
  id: string;
  seq_id?: number;
  agent?: string;
  model_type: ModelType;
  title: string | null;
  title_type: TitleType;
  version?: number;
  current_message_id?: number | null;
  pinned: boolean;
  is_empty?: boolean;
  inserted_at: number;
  updated_at: number;
}

export interface CreateSessionResponse {
  chat_session: ChatSession;
  ttl_seconds: number;
}

export interface FetchSessionsRequest {
  lte_cursor?: {
    pinned?: boolean;
    updated_at?: number;
  };
}

export interface FetchSessionsResponse {
  chat_sessions: ChatSessionSummary[];
  has_more: boolean;
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  title_type: TitleType;
  pinned: boolean;
  model_type: ModelType;
  updated_at: number;
}

export interface DeleteSessionRequest {
  chat_session_id: string;
}

export interface UpdateTitleRequest {
  chat_session_id: string;
  title: string;
}

export interface UpdatePinnedRequest {
  chat_session_id: string;
  pinned: boolean;
}

// ─── Chat Messages ───────────────────────────────────────────

export interface MessageFragment {
  id: number;
  type: FragmentType;
  content: string;
  references?: MessageReference[];
  stage_id?: number;
}

export interface MessageReference {
  url?: string;
  title?: string;
  content?: string;
}

export interface ChatMessage {
  message_id: number;
  parent_id: number | null;
  model: string;
  role: MessageRole;
  thinking_enabled: boolean;
  ban_edit: boolean;
  ban_regenerate: boolean;
  status: MessageStatus;
  incomplete_message: string | null;
  accumulated_token_usage: number;
  feedback: FeedbackType | null;
  inserted_at: number;
  search_enabled: boolean;
  fragments: MessageFragment[];
  conversation_mode?: ConversationMode;
  has_pending_fragment: boolean;
  auto_continue: boolean;
  search_triggered: boolean;
}

export interface HistoryMessagesResponse {
  chat_session: ChatSession;
  chat_messages: ChatMessage[];
  cache_control: CacheControl;
  cache_reset_at: number;
}

// ─── Completion (SSE) ────────────────────────────────────────

export interface CompletionRequest {
  chat_session_id: string;
  parent_message_id: number | null;
  model_type: ModelType;
  prompt: string;
  ref_file_ids: string[];
  thinking_enabled: boolean;
  search_enabled: boolean;
  action: string | null;
  preempt: boolean;
}

export type SSEEvent =
  | SSEReadyEvent
  | SSEUpdateSessionEvent
  | SSEDataEvent
  | SSEPatchEvent
  | SSEStatusEvent
  | SSETitleEvent
  | SSECloseEvent;

export interface SSEReadyEvent {
  event: 'ready';
  data: {
    request_message_id: number;
    response_message_id: number;
    model_type: ModelType;
  };
}

export interface SSEUpdateSessionEvent {
  event: 'update_session';
  data: {
    updated_at: number;
  };
}

export interface SSEDataEvent {
  event?: never;
  data: {
    v: {
      response: ChatMessage;
    };
  };
}

export interface SSEPatchEvent {
  event?: never;
  data: {
    p: string;
    o: 'BATCH';
    v: Array<{
      p: string;
      v: unknown;
    }>;
  };
}

export interface SSEStatusEvent {
  event?: never;
  data: {
    p: string;
    o: 'SET';
    v: MessageStatus;
  };
}

export interface SSETitleEvent {
  event: 'title';
  data: {
    content: string;
  };
}

export interface SSECloseEvent {
  event: 'close';
  data: {
    click_behavior: 'none' | string;
    auto_resume: boolean;
  };
}

// ─── Message Actions ─────────────────────────────────────────

export interface EditMessageRequest {
  chat_session_id: string;
  message_id: number;
  content: string;
}

export interface MessageFeedbackRequest {
  chat_session_id: string;
  message_id: number;
  feedback: FeedbackType;
}

export interface ContinueRequest {
  chat_session_id: string;
  response_message_id: number;
}

export interface RegenerateRequest {
  chat_session_id: string;
  response_message_id: number;
}

export interface ResumeStreamRequest {
  chat_session_id: string;
  response_message_id: number;
}

export interface StopStreamRequest {
  chat_session_id: string;
  response_message_id: number;
}

// ─── Proof of Work ───────────────────────────────────────────

export interface CreatePowChallengeRequest {
  target_path: string;
}

export interface PowChallenge {
  algorithm: 'DeepSeekHashV1';
  challenge: string;
  salt: string;
  signature: string;
  difficulty: number;
  expire_at: number;
  expire_after: number;
  target_path: string;
}

export interface PowResponse {
  algorithm: 'DeepSeekHashV1';
  challenge: string;
  salt: string;
  answer: number;
  signature: string;
  target_path: string;
}

// ─── File Management ─────────────────────────────────────────

export interface FileUploadResponse {
  id: string;
  status: FileStatus;
  file_name: string;
  from_share: boolean;
  file_size: number;
  model_kind: ModelKind;
  token_usage: number | null;
  error_code: string | null;
  inserted_at: number;
  updated_at: number;
  is_image: boolean;
  audit_result: null | unknown;
}

export interface FileInfo extends FileUploadResponse {
  signed_path: string;
}

export interface FetchFilesResponse {
  files: FileInfo[];
}

export interface FileFeature {
  token_limit: number;
  token_limit_with_thinking: number;
  max_input_file_count: number;
  max_upload_file_size: number;
  support_file_exts: string[];
  conflict_with_search: boolean;
  vision: boolean;
  enable_thumbnail: boolean;
}

// ─── Client Settings ─────────────────────────────────────────

export interface SettingsEntry<T> {
  id: number;
  value: T;
}

export interface MainSettings {
  sse_auto_resume_timeout: SettingsEntry<number>;
  chat_hcaptcha: SettingsEntry<boolean>;
  launch_clean_session_interval_seconds: SettingsEntry<number>;
  hif_max_retry_interval_secs: SettingsEntry<number>;
  completion_request_timeout_ms: SettingsEntry<number>;
  edit_request_timeout_ms: SettingsEntry<number>;
  regenerate_request_timeout_ms: SettingsEntry<number>;
  continue_request_timeout_ms: SettingsEntry<number>;
  resume_request_timeout_ms: SettingsEntry<number>;
  auto_resume_request_timeout_ms: SettingsEntry<number>;
  search_state_on_launch: SettingsEntry<string>;
  search_state_on_manually_created_chat: SettingsEntry<string>;
  search_state_on_automatically_created_chat: SettingsEntry<string>;
  search_state_on_login: SettingsEntry<string>;
  search_state_trigger: SettingsEntry<{ trigger: string; trigger_version: number }>;
  allow_file_with_search: SettingsEntry<boolean>;
  normal_history_and_file_token_limit: SettingsEntry<number>;
  r1_history_and_file_token_limit: SettingsEntry<number>;
  volcengine_enabled: SettingsEntry<string>;
  pow_prefetch: SettingsEntry<boolean>;
  pow_prefetch_count: SettingsEntry<number>;
  image_cache_invalidate_before: SettingsEntry<number>;
  conversation_search_enabled: SettingsEntry<boolean>;
  picture_compress_format: SettingsEntry<string>;
  photo_picker_compress_ratio: SettingsEntry<number>;
}

export interface ModelSettings {
  model_configs: SettingsEntry<ModelConfig[]>;
  image_cache_invalidate_before: SettingsEntry<number>;
}

export interface ModelConfig {
  model_type: ModelType;
  name: string;
  description: string;
  welcome_msg: string;
  is_default: boolean;
  enabled: boolean;
  switchable: boolean;
  show_model_name_in_session: boolean;
  edit_quota: number;
  regenerate_quota: number;
  input_character_limit: number;
  think_feature: Record<string, unknown>;
  search_feature: Record<string, unknown> | null;
  regenerate_options: unknown;
  file_feature: FileFeature | null;
  tips: {
    upload_panel_hint?: string;
  };
}

export interface WebUpgradeSettings {
  silent_refresh: SettingsEntry<boolean>;
  show_refresh_prompt: SettingsEntry<boolean>;
  refresh_prompt_content: SettingsEntry<{
    title: string;
    body: string;
    confirm_button_text: string;
    cancel_button_text: string;
  }>;
  force_refresh: SettingsEntry<boolean>;
}

export type SettingsScope = 'main' | 'model' | 'web_upgrade' | 'banner';

export interface ClientSettingsRequest {
  did: string;
  scope: SettingsScope;
}

// ─── Sharing ─────────────────────────────────────────────────

export interface CreateShareRequest {
  chat_session_id: string;
}

export interface DeleteShareRequest {
  share_id: string;
}

// ─── Search / Index ──────────────────────────────────────────

export interface IndexPrepareRequest {
  chat_session_id?: string;
}

export interface IndexQueryRequest {
  query: string;
  limit?: number;
}
