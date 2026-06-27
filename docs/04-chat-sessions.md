# Chat Sessions

## Create Session

### `POST /api/v0/chat_session/create`

Create a new chat session. Called automatically on page load or when starting a new chat.

### Request

Empty body `{}`.

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": {
      "chat_session": {
        "id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
        "seq_id": 204723011,
        "agent": "chat",
        "model_type": "default",
        "title": null,
        "title_type": "WIP",
        "version": 0,
        "current_message_id": null,
        "pinned": false,
        "inserted_at": 1782559811.789,
        "updated_at": 1782559811.789
      },
      "ttl_seconds": 259200
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Session unique identifier |
| `seq_id` | number | Sequential ID |
| `model_type` | string | Model type (`default`, `expert`, `vision`) |
| `title` | string\|null | Session title (null until set) |
| `title_type` | string | `WIP` (new, title pending) \| `SYSTEM` (auto-generated) \| `USER` (set via `update_title`) |
| `pinned` | boolean | Whether session is pinned |
| `ttl_seconds` | number | Session TTL (259200 = 3 days) |

---

## Fetch Sessions Page

### `GET /api/v0/chat_session/fetch_page`

Get paginated list of chat sessions.

### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `lte_cursor.pinned` | string | Filter by pinned status (`true`/`false`) |
| `lte_cursor.updated_at` | number | Cursor for pagination |
| `lte_cursor.id` | string | Cursor for pagination |

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": {
      "chat_sessions": [
        {
          "id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
          "seq_id": 204723011,
          "agent": "chat",
          "model_type": "default",
          "title": "My Chat",
          "title_type": "FIXED",
          "version": 1,
          "current_message_id": 4,
          "pinned": false,
          "inserted_at": 1782559811.789,
          "updated_at": 1782559842.561
        }
      ],
      "has_more": false
    }
  }
}
```

---

## Update Title

### `POST /api/v0/chat_session/update_title`

Rename a chat session.

### Request

```json
{
  "chat_session_id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
  "title": "New Session Name"
}
```

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": ""
  }
}
```

---

## Update Pinned

### `POST /api/v0/chat_session/update_pinned`

Pin or unpin a chat session.

### Request

```json
{
  "chat_session_id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
  "pinned": true
}
```

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": ""
  }
}
```

---

## Delete Session

### `POST /api/v0/chat_session/delete`

Delete a chat session.

### Request

```json
{
  "chat_session_id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0"
}
```

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": ""
  }
}
```

---

## Delete All Sessions

### `POST /api/v0/chat_session/delete_all`

Delete every chat session for the current user.

### Request

Empty body `{}`.

### Response

Same envelope; `biz_data` is `""`.
