import type { ApiResponse, BearerToken, UserId } from "./common";

// ─── login ────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  /** Empty when logging in by email. */
  mobile: string;
  password: string;
  /** Phone area code; empty for email login. */
  area_code: string;
  /**
   * Device identifier. Observed as a UUID v4 string persisted in
   * `localStorage` (NOT a SHA-512 hash, NOT base64 random).
   */
  device_id: string;
  os: "web" | "ios" | "android";
}

export interface UserChatSettings {
  is_muted: 0 | 1;
  mute_until: number | null;
}

export interface User {
  id: UserId;
  token: BearerToken;
  /** Masked email, e.g. `geek*********doit@gmail.com`. */
  email: string;
  mobile_number: string;
  area_code: string;
  status: number;
  id_profile: string | null;
  id_profiles: string[];
  chat: UserChatSettings;
  has_legacy_chat_history: boolean;
  need_birthday: boolean;
}

/**
 * NOTE: the login endpoint wraps the user in a *second* `code`/`msg`/`user`
 * envelope inside `biz_data` (unlike most other endpoints which put the
 * payload directly in `biz_data`). The `current` endpoint, by contrast,
 * returns `User` directly in `biz_data`.
 */
export interface LoginResponseData {
  code: number;
  msg: string;
  user: User;
}

export type LoginResponse = ApiResponse<LoginResponseData>;

// ─── current user ─────────────────────────────────────────────

/** `GET /api/v0/users/current` – returns `User` directly in `biz_data`. */
export type CurrentUserResponse = ApiResponse<User>;

// ─── user settings ────────────────────────────────────────────

export interface UserSettings {
  training_allowed: boolean;
}

export type UserSettingsResponse = ApiResponse<UserSettings>;

// ─── update settings ──────────────────────────────────────────

export interface UpdateUserSettingsRequest {
  settings: Partial<UserSettings>;
}

export type UpdateUserSettingsResponse = ApiResponse<UserSettings>;

// ─── misc users endpoints ─────────────────────────────────────

export interface CreateEmailVerificationCodeRequest {
  email: string;
  usage: "register" | "bind" | "reset_password";
}

export interface CreateSmsVerificationCodeRequest {
  mobile: string;
  area_code: string;
  usage: "register" | "bind" | "reset_password";
}

export interface CreateGuestChallengeRequest {
  /** Anonymous PoW challenge request for unauthenticated users. */
  target_path: string;
}

export interface SetBirthdayRequest {
  birthday: string; // YYYY-MM-DD
}

export type LogoutAllSessionsResponse = ApiResponse<string>;
