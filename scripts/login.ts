import { apiRequest, generateDeviceId } from "./client";
import type { LoginResponse, UserSettingsResponse } from "../types";

const EMAIL = process.env.DEEPSEEK_EMAIL || "";
const PASSWORD = process.env.DEEPSEEK_PASSWORD || "";

if (!EMAIL || !PASSWORD) {
  console.error("Please set DEEPSEEK_EMAIL and DEEPSEEK_PASSWORD env vars");
  process.exit(1);
}

async function login() {
  const deviceId = generateDeviceId();

  console.log("Logging in...");
  const response = await apiRequest<LoginResponse>(
    { deviceId },
    "POST",
    "/api/v0/users/login",
    {
      email: EMAIL,
      mobile: "",
      password: PASSWORD,
      area_code: "",
      device_id: deviceId,
      os: "web",
    }
  );

  if (response.code !== 0 || response.data.biz_code !== 0) {
    console.error("Login failed:", response);
    process.exit(1);
  }

  const { user } = response.data.biz_data;
  console.log("\n=== Login Successful ===");
  console.log("User ID:", user.id);
  console.log("Token:", user.token);
  console.log("Email:", user.email);

  // Get user settings
  const settingsResponse = await apiRequest<UserSettingsResponse>(
    { token: user.token, deviceId },
    "GET",
    "/api/v0/users/settings"
  );

  console.log("\n=== User Settings ===");
  console.log(JSON.stringify(settingsResponse.data.biz_data, null, 2));

  // Save token to .env file for other scripts
  const envContent = `\nDEEPSEEK_TOKEN=${user.token}\nDEEPSEEK_DEVICE_ID=${deviceId}\n`;
  const fs = await import("fs");
  fs.appendFileSync(".env", envContent);
  console.log("\nToken saved to .env file");
}

login().catch(console.error);
