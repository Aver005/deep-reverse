# Share

## Create Share

### `POST /api/v0/share/create`

Create a public share link for selected messages in a chat session.

### Request

```json
{
  "chat_session_id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
  "message_ids": [1, 2]
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `chat_session_id` | UUID | Yes | The chat session to share |
| `message_ids` | number[] | Yes | Message IDs to include |

### Response

```json
{ "biz_data": { "share_id": "4gcagsntmhxv292p3i" } }
```

Share URL: `https://chat.deepseek.com/share/<share_id>`

---

## List Shares

### `GET /api/v0/share/list`

List the user's shares. **`count` is required** – without it the server
returns a validation error: `{"detail":[{"loc":"query.count"}]}`.

### Query Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `count` | number | Yes | Page size |

### Response

```json
{
  "biz_data": {
    "shares": [
      {
        "share_id": "4gcagsntmhxv292p3i",
        "hint": "What is 3+5? Reply in one word.",
        "created_at": 1782562404.552,
        "chat_session_id": "ab85a2fa-beab-443f-a000-32fb41ffa217"
      }
    ],
    "has_more": false
  }
}
```

| Field | Type | Description |
|---|---|---|
| `share_id` | string | Share identifier |
| `hint` | string | First user message, used as preview |
| `created_at` | number | Creation timestamp (seconds) |
| `chat_session_id` | UUID | Source session |

---

## Share Content

### `GET /api/v0/share/content`

Fetch the contents of a share. **Public** – does not require authentication.

### Query Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| `share_id` | string | Yes | Share identifier |

### Response

```json
{
  "biz_data": {
    "title": "Shared Conversation",
    "messages": [
      {
        "message_id": 1, "parent_id": null, "role": "USER",
        "status": "FINISHED", "fragments": [
          { "id": 1, "type": "REQUEST", "content": "What is 3+5? Reply in one word." }
        ]
      },
      {
        "message_id": 2, "parent_id": 1, "role": "ASSISTANT",
        "status": "FINISHED", "fragments": [
          { "id": 2, "type": "THINK", "content": "...", "elapsed_secs": 1.21, "references": [], "stage_id": 1 },
          { "id": 3, "type": "RESPONSE", "content": "8", "references": [], "stage_id": 1 }
        ]
      }
    ],
    "model_type": "default"
  }
}
```

`messages` items have the same shape as `chat_messages` from
`history_messages`, including `THINK` / `RESPONSE` / `REQUEST` fragments.

---

## Delete Share

### `POST /api/v0/share/delete`

Delete a share link.

### Request

```json
{ "share_id": "4gcagsntmhxv292p3i" }
```

---

## Fork Share

### `POST /api/v0/share/fork`

Copy a shared conversation into the current user's account as a new chat
session.

### Request

```json
{ "share_id": "4gcagsntmhxv292p3i" }
```

### Response

```json
{ "biz_data": { "chat_session_id": "<new session uuid>" } }
```

---

## Notes

- Anyone with the share link can view the shared conversation (`share/content`
  requires no auth).
- Only the `message_ids` passed to `share/create` are included.
- Shares can be managed in **Settings → Data** in the web UI.
