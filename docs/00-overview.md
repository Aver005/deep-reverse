# DeepSeek Chat API Specification

## Overview

Reverse-engineered HTTP API used by the `chat.deepseek.com` web client.

**Base URL:** `https://chat.deepseek.com`

**API Version:** v0

**Authentication:** Bearer token in the `Authorization` header, obtained from
`POST /api/v0/users/login` and refreshed via `GET /api/v0/users/current`.

---

## Table of Contents

- [Common](./01-common.md) — envelope, headers, pagination, device id, PoW overview
- [Authentication](./02-authentication.md)
- [Client Settings](./03-client-settings.md)
- [Chat Sessions](./04-chat-sessions.md)
- [Chat Completion](./05-chat-completion.md)
- [File Upload](./06-file-upload.md)
- [Share](./07-share.md)
- [POW Challenge](./08-pow-challenge.md)
- [SSE Protocol](./09-sse-protocol.md)
- [Model Switching](./10-model-switching.md)
- [Search / Index](./11-search-index.md)
- [Export](./12-export.md)
- [Feature Flags & Telemetry](./13-feature-flags-telemetry.md)
- [Scenarios](./15-scenarios.md) — end-to-end flows
- [Page Load Sequence](./16-page-load-sequence.md)

---

## Common Request Headers

Every API request carries these (observed 2026-06-27, web client v2.0.0):

| Header | Value | Notes |
|---|---|---|
| `authorization` | `Bearer <token>` | Omitted on login / public endpoints |
| `x-client-locale` | `ru` / `en` / ... | UI locale |
| `x-client-platform` | `web` | |
| `x-client-bundle-id` | `com.deepseek.chat` | |
| `x-app-version` | `2.0.0` | |
| `x-client-version` | `2.0.0` | |
| `x-client-timezone-offset` | `10800` | Offset in seconds (here +3h) |
| `user-agent` | Chrome UA string | |
| `x-ds-pow-response` | base64 JSON | Only on PoW-protected endpoints |
| `x-hif-leim` / `x-hif-dliq` | opaque blobs | Feature-flag echo from `hif-*` |
| `content-type` | `application/json` | For JSON bodies |

---

## Response Envelope

All JSON responses share a two-level envelope:

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": { /* endpoint payload */ }
  }
}
```

- `code` / `biz_code`: `0` = success; non-zero on error.
- `msg` / `biz_msg`: empty on success, error text otherwise.
- `biz_data`: the actual endpoint payload (shape varies per endpoint).

**Exception:** `POST /api/v0/users/login` wraps the user in an extra
`{ code, msg, user }` object *inside* `biz_data`. `GET /api/v0/users/current`
returns `User` directly in `biz_data` (no extra wrap). See
[Authentication](./02-authentication.md).

---

## Verification Notes (2026-06-27)

Several values in earlier drafts were corrected against live traffic:

| Field | Wrong guesses | Verified value |
|---|---|---|
| `device_id` | "SHA-512 fingerprint" / "base64 random" | UUID v4 in `localStorage` |
| PoW algorithm | "SHA-256 based" | `DeepSeekHashV1`, SHA-3 via `sha3_wasm_bg.wasm` |
| `TitleType` | `MANUAL` / `FIXED` | `WIP` \| `SYSTEM` \| `USER` |
| `FragmentType` | `THINKING` (v1); `RESPONSE`+`THINK` only (v2) | `REQUEST` \| `RESPONSE` \| `THINK` |
| `share/create` body | `{ chat_session_id }` only | `{ chat_session_id, message_ids: number[] }` |
