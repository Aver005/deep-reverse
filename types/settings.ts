import type { ApiResponse, DeviceId } from "./common";

export type SettingsScope = "main" | "model" | "web_upgrade" | "banner";

export interface SettingsQueryParams {
  did: DeviceId;
  scope: SettingsScope;
}

export interface SettingItem<T = unknown> {
  id: number;
  value: T;
}

/**
 * Feature-flag objects. In observed traffic these are empty objects when
 * the feature is available and `null` when unavailable; the server may add
 * fields in the future. Typed loosely to stay forward-compatible.
 */
export type ThinkFeature = Record<string, unknown> | null;

export type SearchFeature = Record<string, unknown> | null;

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

export interface ModelConfig {
  model_type: string;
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
  think_feature: ThinkFeature;
  search_feature: SearchFeature;
  regenerate_options: unknown | null;
  file_feature: FileFeature | null;
  tips: {
    upload_panel_hint: string;
  };
}

export interface MainSettings {
  sse_auto_resume_timeout: SettingItem<number>;
  chat_hcaptcha: SettingItem<boolean>;
  launch_clean_session_interval_seconds: SettingItem<number>;
  hif_max_retry_interval_secs: SettingItem<number>;
  completion_request_timeout_ms: SettingItem<number>;
  edit_request_timeout_ms: SettingItem<number>;
  regenerate_request_timeout_ms: SettingItem<number>;
  continue_request_timeout_ms: SettingItem<number>;
  resume_request_timeout_ms: SettingItem<number>;
  auto_resume_request_timeout_ms: SettingItem<number>;
  search_state_on_launch: SettingItem<string>;
  search_state_on_manually_created_chat: SettingItem<string>;
  search_state_on_automatically_created_chat: SettingItem<string>;
  search_state_on_login: SettingItem<string>;
  search_state_trigger: SettingItem<{
    trigger: string;
    trigger_version: number;
  }>;
  allow_file_with_search: SettingItem<boolean>;
  normal_history_and_file_token_limit: SettingItem<number>;
  r1_history_and_file_token_limit: SettingItem<number>;
  volcengine_enabled: SettingItem<string>;
  pow_prefetch: SettingItem<boolean>;
  pow_prefetch_count: SettingItem<number>;
  image_cache_invalidate_before: SettingItem<number>;
  conversation_search_enabled: SettingItem<boolean>;
  picture_compress_format: SettingItem<string>;
  photo_picker_compress_ratio: SettingItem<number>;
}

export interface ModelSettings {
  model_configs: SettingItem<ModelConfig[]>;
  image_cache_invalidate_before: SettingItem<number>;
}

export interface MainSettingsData {
  version: number;
  settings: MainSettings;
}

export interface ModelSettingsData {
  version: number;
  settings: ModelSettings;
}

export type MainSettingsResponse = ApiResponse<MainSettingsData>;
export type ModelSettingsResponse = ApiResponse<ModelSettingsData>;

export interface SettingsReportRequest {
  settings_ids: number[];
  did: DeviceId;
  sso_id: string;
}

export type SettingsReportResponse = ApiResponse<string>;
