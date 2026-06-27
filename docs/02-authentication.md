# Authentication

## Login

### `POST /api/v0/users/login`

Authenticate and receive a bearer token.

### Request

```json
{
  "email": "user@example.com",
  "mobile": "",
  "password": "password123",
  "area_code": "",
  "device_id": "c4a28e56-20d1-4938-bff7-2ad72ace54ae",
  "os": "web"
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `email` | string | Yes* | User email (*or `mobile`+`area_code`) |
| `mobile` | string | No | Mobile number (for SMS login) |
| `password` | string | Yes | Plain text password |
| `area_code` | string | No | Phone area code |
| `device_id` | string | Yes | UUID v4 (see [Common](./01-common.md#device-id)) |
| `os` | string | Yes | `web` \| `ios` \| `android` |

### Response

**Note:** login wraps the user in an *extra* `{ code, msg, user }` object
inside `biz_data` (most other endpoints put the payload directly in
`biz_data`).

```json
{
  "code": 0, "msg": "",
  "data": { "biz_code": 0, "biz_msg": "",
    "biz_data": {
      "code": 0, "msg": "",
      "user": {
        "id": "37a38048-2a81-470b-8e96-56d8136faaa1",
        "token": "XN2OxOC8zXXl9Dgox5o5dMGKyDmQCLqYJKfy1AxWnS6aJ5/wOATpS94Q/Vqqe/Kk",
        "email": "geek*********doit@gmail.com",
        "mobile_number": "", "area_code": "",
        "status": 0,
        "id_profile": null, "id_profiles": [],
        "chat": { "is_muted": 0, "mute_until": null },
        "has_legacy_chat_history": false,
        "need_birthday": false
      }
    }
  }
}
```

`token` is used as `Authorization: Bearer <token>` on subsequent requests.

---

## Current User

### `GET /api/v0/users/current`

Returns the authenticated user **directly in `biz_data`** (no extra wrap,
unlike login).

```json
{ "code": 0, "msg": "",
  "data": { "biz_code": 0, "biz_msg": "",
    "biz_data": { "id": "...", "token": "...", "email": "...", /* ...same shape as login.user */ }
  }
}
```

---

## User Settings

### `GET /api/v0/users/settings`

User-specific settings (separate from client settings).

```json
{ "biz_data": { "training_allowed": true } }
```

### `POST /api/v0/users/update_settings`

Update user settings. Body: `{ "settings": { "training_allowed": false } }`.

---

## Verification Codes

### `POST /api/v0/users/create_email_verification_code`

Request an email verification code (for register / bind / reset_password).

| Field | Type | Description |
|---|---|---|
| `email` | string | Recipient |
| `usage` | string | `register` \| `bind` \| `reset_password` |

### `POST /api/v0/users/create_sms_verification_code`

Request an SMS verification code.

| Field | Type | Description |
|---|---|---|
| `mobile` | string | Phone number |
| `area_code` | string | Area code |
| `usage` | string | `register` \| `bind` \| `reset_password` |

---

## Guest Challenge

### `POST /api/v0/users/create_guest_challenge`

Issue a PoW challenge for unauthenticated users (same shape as
`chat/create_pow_challenge`). Body: `{ "target_path": "..." }`.

---

## Sessions & Account

### `POST /api/v0/users/logout_all_sessions`

Revoke all sessions for the current user. Empty body.

### `POST /api/v0/users/set_birthday`

Set the user's birthday (prompted when `need_birthday: true`).

| Field | Type | Description |
|---|---|---|
| `birthday` | string | `YYYY-MM-DD` |
