# DeepSeek Chat API Endpoints

Base URL: `https://chat.deepseek.com/api/v0`

## Common Headers

### Request Headers
```
x-client-locale: ru
x-client-platform: web
x-client-bundle-id: com.deepseek.chat
x-app-version: 2.0.0
x-client-version: 2.0.0
x-client-timezone-offset: 10800
authorization: Bearer <token>
x-ds-pow-response: <base64 PoW response>  (for protected endpoints)
content-type: application/json
```

### Response Envelope
All responses follow:
```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": { ... }
  }
}
```

---

## Authentication & Users

### POST /api/v0/users/login
Login with email/password.

**Request:**
```json
{
  "email": "string",
  "mobile": "",
  "password": "string",
  "area_code": "",
  "device_id": "string (SHA-512 hashed device fingerprint)",
  "os": "web"
}
```

**Response (biz_data):**
```json
{
  "code": 0,
  "msg": "",
  "user": {
    "id": "uuid",
    "token": "string (JWT-like token)",
    "email": "string (masked)",
    "mobile_number": "",
    "area_code": "",
    "status": 0,
    "id_profile": null,
    "id_profiles": [],
    "chat": {
      "is_muted": 0,
      "mute_until": null
    },
    "has_legacy_chat_history": false,
    "need_birthday": false
  }
}
```

### GET /api/v0/users/current
Get current user info.

**Response:** Same user object as login response.

### GET /api/v0/users/settings
Get user settings.

### POST /api/v0/users/update_settings
Update user settings.

### POST /api/v0/users/create_email_verification_code
Request email verification code.

### POST /api/v0/users/create_sms_verification_code
Request SMS verification code.

### POST /api/v0/users/create_guest_challenge
Create guest challenge (for unauthenticated users).

### POST /api/v0/users/logout_all_sessions
Logout from all sessions.

### POST /api/v0/users/set_birthday
Set user birthday.

---

## Chat Sessions

### POST /api/v0/chat_session/create
Create a new chat session.

**Request:** `{}` (empty body)

**Response (biz_data):**
```json
{
  "chat_session": {
    "id": "uuid",
    "seq_id": 204722989,
    "agent": "chat",
    "model_type": "default",
    "title": null,
    "title_type": "WIP",
    "version": 0,
    "current_message_id": null,
    "pinned": false,
    "inserted_at": 1782559789.408,
    "updated_at": 1782559789.408
  },
  "ttl_seconds": 259200
}
```

### GET /api/v0/chat_session/fetch_page
Fetch paginated chat sessions.

**Query Params:**
- `lte_cursor.pinned` - Filter by pin status (e.g., `false`)

**Response (biz_data):**
```json
{
  "chat_sessions": [
    {
      "id": "uuid",
      "title": "string",
      "title_type": "SYSTEM | MANUAL",
      "pinned": false,
      "model_type": "default",
      "updated_at": 1782559850.467
    }
  ],
  "has_more": false
}
```

### POST /api/v0/chat_session/delete
Delete a chat session.

**Request:**
```json
{
  "chat_session_id": "uuid"
}
```

### POST /api/v0/chat_session/delete_all
Delete all chat sessions.

**Request:** `{}`

### POST /api/v0/chat_session/update_title
Update chat session title.

**Request:**
```json
{
  "chat_session_id": "uuid",
  "title": "New Title"
}
```

### POST /api/v0/chat_session/update_pinned
Toggle pinned status.

**Request:**
```json
{
  "chat_session_id": "uuid",
  "pinned": true
}
```

---

## Chat Messages

### GET /api/v0/chat/history_messages
Get message history for a session.

**Query Params:**
- `chat_session_id` - Session UUID

**Response (biz_data):**
```json
{
  "chat_session": {
    "id": "uuid",
    "title": "string",
    "title_type": "SYSTEM",
    "model_type": "default",
    "pinned": false,
    "updated_at": 1782559842.548,
    "seq_id": 204723042,
    "agent": "chat",
    "version": 2,
    "is_empty": false,
    "current_message_id": 2,
    "inserted_at": 1782559811.789
  },
  "chat_messages": [
    {
      "message_id": 1,
      "parent_id": null,
      "model": "",
      "role": "USER",
      "thinking_enabled": false,
      "ban_edit": false,
      "ban_regenerate": false,
      "status": "FINISHED",
      "incomplete_message": null,
      "accumulated_token_usage": 49,
      "feedback": null,
      "inserted_at": 1782559841.143,
      "search_enabled": true,
      "fragments": [
        {
          "id": 1,
          "type": "REQUEST",
          "content": "User message text"
        }
      ],
      "has_pending_fragment": false,
      "auto_continue": false,
      "search_triggered": false
    }
  ],
  "cache_control": "REPLACE",
  "cache_reset_at": 1782559894
}
```

### POST /api/v0/chat/completion
Send a message and get completion via SSE.

**Request:**
```json
{
  "chat_session_id": "uuid",
  "parent_message_id": null,
  "model_type": "default",
  "prompt": "Message text",
  "ref_file_ids": [],
  "thinking_enabled": false,
  "search_enabled": true,
  "action": null,
  "preempt": false
}
```

**Response:** Server-Sent Events (SSE) stream

**Events:**

1. `event: ready`
```json
{
  "request_message_id": 1,
  "response_message_id": 2,
  "model_type": "default"
}
```

2. `event: update_session`
```json
{
  "updated_at": 1782559850.077653
}
```

3. Data (no event) - Message fragment
```json
{
  "v": {
    "response": {
      "message_id": 2,
      "parent_id": 1,
      "model": "",
      "role": "ASSISTANT",
      "thinking_enabled": false,
      "ban_edit": false,
      "ban_regenerate": false,
      "status": "WIP",
      "incomplete_message": null,
      "accumulated_token_usage": 0,
      "feedback": null,
      "inserted_at": 1782559850.066455,
      "search_enabled": true,
      "fragments": [
        {
          "id": 2,
          "type": "RESPONSE",
          "content": "Response text content",
          "references": [],
          "stage_id": 1
        }
      ],
      "conversation_mode": "DEFAULT",
      "has_pending_fragment": false,
      "auto_continue": false,
      "search_triggered": false
    }
  }
}
```

4. Data - Patch operations
```json
{
  "p": "response",
  "o": "BATCH",
  "v": [
    { "p": "accumulated_token_usage", "v": 50 },
    { "p": "quasi_status", "v": "FINISHED" }
  ]
}
```

5. Data - Status update
```json
{
  "p": "response/status",
  "o": "SET",
  "v": "FINISHED"
}
```

6. `event: title`
```json
{
  "content": "Auto-generated chat title"
}
```

7. `event: close`
```json
{
  "click_behavior": "none",
  "auto_resume": false
}
```

### POST /api/v0/chat/regenerate
Regenerate the last assistant response.

### POST /api/v0/chat/continue
Continue an incomplete response.

### POST /api/v0/chat/edit_message
Edit a sent message.

**Request:**
```json
{
  "chat_session_id": "uuid",
  "message_id": 1,
  "content": "Edited message text"
}
```

### POST /api/v0/chat/stop_stream
Stop an ongoing stream.

### POST /api/v0/chat/resume_stream
Resume an interrupted stream.

### POST /api/v0/chat/message_feedback
Submit feedback on a message.

**Request:**
```json
{
  "chat_session_id": "uuid",
  "message_id": 2,
  "feedback": "like | dislike"
}
```

### POST /api/v0/chat/create_pow_challenge
Create a Proof-of-Work challenge.

**Request:**
```json
{
  "target_path": "/api/v0/chat/completion"
}
```

**Response (biz_data):**
```json
{
  "challenge": {
    "algorithm": "DeepSeekHashV1",
    "challenge": "hex string",
    "salt": "hex string",
    "signature": "hex string",
    "difficulty": 144000,
    "expire_at": 1782560149106,
    "expire_after": 300000,
    "target_path": "/api/v0/chat/completion"
  }
}
```

---

## File Management

### POST /api/v0/file/upload_file
Upload a file (multipart/form-data).

**Headers:**
```
x-file-size: <size_in_bytes>
x-ds-pow-response: <base64 PoW response>
x-thinking-enabled: 0
x-model-type: default
content-type: multipart/form-data; boundary=...
```

**Response (biz_data):**
```json
{
  "id": "file-uuid",
  "status": "PENDING",
  "file_name": "filename.txt",
  "from_share": false,
  "file_size": 39,
  "model_kind": "NORMAL",
  "token_usage": null,
  "error_code": null,
  "inserted_at": 1782559957.714,
  "updated_at": 1782559957.714,
  "is_image": false,
  "audit_result": null
}
```

### GET /api/v0/file/fetch_files
Get file info by IDs.

**Query Params:**
- `file_ids` - Comma-separated file UUIDs

**Response (biz_data):**
```json
{
  "files": [
    {
      "id": "file-uuid",
      "status": "SUCCESS | PENDING | FAILED",
      "file_name": "filename.txt",
      "from_share": false,
      "file_size": 39,
      "model_kind": "NORMAL",
      "token_usage": 9,
      "error_code": null,
      "inserted_at": 1782559957.714,
      "updated_at": 1782559958.0,
      "signed_path": "/file?file_id=...&state=...",
      "is_image": false,
      "audit_result": null
    }
  ]
}
```

### POST /api/v0/file/fork_file_task
Fork a file processing task.

---

## Client Settings

### GET /api/v0/client/settings
Fetch client settings.

**Query Params:**
- `did` - Device ID
- `scope` - Settings scope (`main`, `model`, `web_upgrade`, `banner`)

**Scopes:**

**main:** General app settings
```json
{
  "version": 52,
  "settings": {
    "sse_auto_resume_timeout": { "id": 714289219, "value": 3000 },
    "chat_hcaptcha": { "id": 58457202, "value": true },
    "launch_clean_session_interval_seconds": { "id": 985220088, "value": 21600 },
    "hif_max_retry_interval_secs": { "id": 1806424694, "value": 600 },
    "completion_request_timeout_ms": { "id": 1429241854, "value": 60000 },
    "edit_request_timeout_ms": { "id": 912299024, "value": 60000 },
    "regenerate_request_timeout_ms": { "id": 962533274, "value": 60000 },
    "continue_request_timeout_ms": { "id": 2001562968, "value": 60000 },
    "resume_request_timeout_ms": { "id": 410318079, "value": 60000 },
    "auto_resume_request_timeout_ms": { "id": 1804498312, "value": 3000 },
    "search_state_on_launch": { "id": 19572873, "value": "on" },
    "search_state_on_manually_created_chat": { "id": 1724703034, "value": "keep" },
    "search_state_on_automatically_created_chat": { "id": 1081694394, "value": "on" },
    "search_state_on_login": { "id": 741308588, "value": "on" },
    "search_state_trigger": { "id": 948828287, "value": { "trigger": "on", "trigger_version": 1 } },
    "allow_file_with_search": { "id": 1291879659, "value": true },
    "normal_history_and_file_token_limit": { "id": 2037161179, "value": 890880 },
    "r1_history_and_file_token_limit": { "id": 1720155256, "value": 890880 },
    "volcengine_enabled": { "id": 591966471, "value": "true" },
    "pow_prefetch": { "id": 1467781796, "value": true },
    "pow_prefetch_count": { "id": 677462759, "value": 1 },
    "image_cache_invalidate_before": { "id": 1806834993, "value": 1777444200000 },
    "conversation_search_enabled": { "id": 38801560, "value": false },
    "picture_compress_format": { "id": 1704976799, "value": "webp" },
    "photo_picker_compress_ratio": { "id": 870509613, "value": 0.8 }
  }
}
```

**model:** Model configurations
```json
{
  "version": 52,
  "settings": {
    "model_configs": {
      "id": 955868413,
      "value": [
        {
          "model_type": "default",
          "name": "Быстрый",
          "description": "For daily conversations, instant response",
          "welcome_msg": "Быстрый режим",
          "is_default": true,
          "enabled": true,
          "switchable": true,
          "show_model_name_in_session": true,
          "edit_quota": 5,
          "regenerate_quota": 5,
          "input_character_limit": 2621440,
          "think_feature": {},
          "search_feature": {},
          "regenerate_options": null,
          "file_feature": { ... },
          "tips": { ... }
        }
      ]
    }
  }
}
```

**web_upgrade:** Version upgrade prompts
```json
{
  "silent_refresh": false,
  "show_refresh_prompt": false,
  "refresh_prompt_content": { ... },
  "force_refresh": false
}
```

**banner:** Banner settings (usually null)

### POST /api/v0/client/settings/report
Report client settings (analytics).

### POST /api/v0/client/span
Client tracing/span (observability).

### POST /api/v0/client/wechat_js_sdk_signature
Get WeChat JS SDK signature.

---

## Search / Index

### POST /api/v0/index/prepare
Prepare search index.

### POST /api/v0/index/query
Execute search query.

---

## Sharing

### POST /api/v0/share/create
Create a share link for a chat session.

### GET /api/v0/share/content
Get shared content.

### POST /api/v0/share/delete
Delete a share.

### POST /api/v0/share/fork
Fork a shared chat to own account.

### GET /api/v0/share/list
List all shares.

---

## Export

### GET /api/v0/download_export_history
Download chat history export.

### POST /api/v0/export_all
Export all user data.

---

## Feature Flag Services

### GET https://hif-leim.deepseek.com/query
Feature flag query (returns encrypted value).

### GET https://hif-dliq.deepseek.com/query
Feature flag query (returns encrypted value).

---

## PoW (Proof of Work) System

The client must solve a hashcash-like challenge before accessing protected endpoints.

### Flow:
1. Client requests `POST /api/v0/chat/create_pow_challenge` with `target_path`
2. Server responds with challenge params: `algorithm`, `challenge`, `salt`, `difficulty`
3. Client computes `DeepSeekHashV1(challenge + salt, nonce)` until finding a hash with enough leading zero bits
4. Client sends result as base64 JSON in `x-ds-pow-response` header

### PoW Response Structure (decoded from base64):
```json
{
  "algorithm": "DeepSeekHashV1",
  "challenge": "hex string",
  "salt": "hex string",
  "answer": 61915,
  "signature": "hex string",
  "target_path": "/api/v0/chat/completion"
}
```
