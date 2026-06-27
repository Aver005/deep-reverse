# Search / Index

Conversation search across chat sessions. Gated by the
`conversation_search_enabled` flag in `main` client settings (observed
`false` – the feature may not be rolled out yet).

## Prepare Index

### `POST /api/v0/index/prepare`

Prepare / refresh the search index. Body:

```json
{ "chat_session_id": "<optional session uuid>" }
```

Omitting `chat_session_id` indexes all of the user's sessions.

## Query Index

### `POST /api/v0/index/query`

Execute a search across conversations.

### Request

```json
{ "query": "deep learning", "limit": 20 }
```

| Field | Type | Required | Description |
|---|---|---|---|
| `query` | string | Yes | Search query |
| `limit` | number | No | Max hits |

### Response

```json
{
  "biz_data": {
    "hits": [
      {
        "chat_session_id": "<uuid>",
        "message_id": 4,
        "snippet": "...deep learning...",
        "score": 0.91
      }
    ],
    "has_more": false
  }
}
```

> The exact response shape is inferred from the client; live capture has not
> yet observed a populated result because `conversation_search_enabled` is
> `false` on the test account.
