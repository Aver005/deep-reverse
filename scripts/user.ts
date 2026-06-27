import { apiRequest, generateDeviceId } from "./client";
import type {
  CurrentUserResponse,
  UserSettingsResponse,
  UpdateUserSettingsRequest,
  UpdateUserSettingsResponse,
  LogoutAllSessionsResponse,
  SetBirthdayRequest,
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

export async function getCurrentUser(): Promise<CurrentUserResponse> {
  return apiRequest<CurrentUserResponse>(config, "GET", "/api/v0/users/current");
}

export async function getUserSettings(): Promise<UserSettingsResponse> {
  return apiRequest<UserSettingsResponse>(config, "GET", "/api/v0/users/settings");
}

export async function updateUserSettings(
  settings: UpdateUserSettingsRequest["settings"]
): Promise<UpdateUserSettingsResponse> {
  return apiRequest<UpdateUserSettingsResponse>(
    config,
    "POST",
    "/api/v0/users/update_settings",
    { settings }
  );
}

export async function logoutAllSessions(): Promise<LogoutAllSessionsResponse> {
  return apiRequest<LogoutAllSessionsResponse>(
    config,
    "POST",
    "/api/v0/users/logout_all_sessions"
  );
}

export async function setBirthday(
  birthday: string
): Promise<unknown> {
  const body: SetBirthdayRequest = { birthday };
  return apiRequest(config, "POST", "/api/v0/users/set_birthday", body);
}

if (import.meta.main) {
  const command = process.argv[2];

  switch (command) {
    case "current": {
      const response = await getCurrentUser();
      const user = response.data.biz_data;
      console.log("\n=== Current User ===");
      console.log("ID:", user.id);
      console.log("Email:", user.email);
      console.log("Phone:", user.mobile_number || "(none)");
      console.log("Has legacy history:", user.has_legacy_chat_history);
      console.log("Need birthday:", user.need_birthday);
      console.log("Chat muted:", user.chat.is_muted === 1);
      break;
    }

    case "settings": {
      const response = await getUserSettings();
      console.log("\n=== User Settings ===");
      console.log(JSON.stringify(response.data.biz_data, null, 2));
      break;
    }

    case "toggle-training": {
      const response = await getCurrentUser();
      const current = (await getUserSettings()).data.biz_data.training_allowed;
      const updated = await updateUserSettings({ training_allowed: !current });
      console.log("Training allowed:", updated.data.biz_data.training_allowed);
      break;
    }

    case "logout-all": {
      const response = await logoutAllSessions();
      console.log("All sessions logged out:", response);
      break;
    }

    case "set-birthday": {
      const birthday = process.argv[3];
      if (!birthday) {
        console.error("Usage: bun run user.ts set-birthday <YYYY-MM-DD>");
        process.exit(1);
      }
      await setBirthday(birthday);
      console.log("Birthday set to:", birthday);
      break;
    }

    default:
      console.log(`
DeepSeek User Manager

Usage:
  bun run user.ts current              Show current user info
  bun run user.ts settings             Show user settings
  bun run user.ts toggle-training      Toggle model training consent
  bun run user.ts logout-all           Logout all sessions
  bun run user.ts set-birthday <date>  Set birthday (YYYY-MM-DD)
      `);
  }
}
