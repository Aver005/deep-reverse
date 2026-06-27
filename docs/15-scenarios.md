# DeepSeek Chat API: Usage Scenarios

## 1. Authentication Flow

```
Browser -> Server: GET /api/v0/client/settings?scope=main
Browser -> Server: GET /api/v0/client/settings?scope=model
Browser -> Server: GET /api/v0/client/settings?scope=web_upgrade
Browser -> Server: POST /api/v0/users/login
  { email, mobile, password, area_code, device_id, os: "web" }
Server -> Browser: { user: { id, token, ... } }
Browser -> Server: GET /api/v0/client/settings?scope=banner
Browser -> Server: POST /api/v0/chat_session/create  (auto-create session)
Browser -> Server: GET /api/v0/chat_session/fetch_page
```

**Token**: Returned in login response, sent as `authorization: Bearer <token>` header.

---

## 2. Loading Chat List

```
Browser -> Server: GET /api/v0/chat_session/fetch_page?lte_cursor.pinned=false
Server -> Browser: { chat_sessions: [{ id, title, title_type, pinned, model_type, updated_at }], has_more }
```

- `title_type`: `SYSTEM` (auto-generated), `USER` (user-set via `update_title`), `WIP` (brand new, title pending)
- Sessions are sorted by `updated_at` descending
- Pagination uses cursor-based approach with `lte_cursor`

---

## 3. Loading Chat History

```
Browser -> Server: GET /api/v0/chat/history_messages?chat_session_id=<uuid>
Server -> Browser: {
  chat_session: { id, title, model_type, version, current_message_id, ... },
  chat_messages: [
    {
      message_id, parent_id, role, status, fragments: [{ id, type: REQUEST|RESPONSE, content, references }],
      accumulated_token_usage, has_pending_fragment, search_triggered, ...
    }
  ],
  cache_control: "REPLACE",
  cache_reset_at: timestamp
}
```

- Messages form a linked list via `parent_id`
- `role`: `USER` or `ASSISTANT`
- `status`: `WIP`, `FINISHED`, or error states
- `cache_control`: Controls client-side caching behavior
- `fragments[].type`: `REQUEST` for user messages, `RESPONSE` for assistant messages
- `references`: URL citations for search-enabled responses

---

## 4. Sending a Message

Full flow with PoW:

```
1. Browser -> Server: POST /api/v0/chat/create_pow_challenge
     { target_path: "/api/v0/chat/completion" }
   Server -> Browser: { challenge: { algorithm, challenge, salt, difficulty, signature, expire_at, target_path } }

2. Browser: Solves PoW (DeepSeekHashV1)

3. Browser -> Server: POST /api/v0/chat/completion
     Headers: x-ds-pow-response: <base64 PoW answer>
     Body: { chat_session_id, parent_message_id, model_type, prompt, ref_file_ids, thinking_enabled, search_enabled, action, preempt }

4. Server -> Browser: SSE stream (text/event-stream)
     event: ready        - { request_message_id, response_message_id, model_type }
     event: update_session - { updated_at }
     data:               - message fragment (contains response text, references)
     data:               - BATCH patch (token usage, status updates)
     data:               - status SET
     event: title        - { content: "Auto-title" }
     event: close        - { click_behavior, auto_resume }
```

### Streaming Events (SSE):

| Event | Purpose | Key Fields |
|-------|---------|------------|
| `ready` | Initial ACK | `request_message_id`, `response_message_id` |
| `update_session` | Session update | `updated_at` |
| `data` (no event) | Message content | `v.response.fragments[].content` |
| `data` BATCH | Incremental updates | `p` (path), `o` (op: BATCH/SET), `v` (value) |
| `title` | Auto-generated title | `content` |
| `close` | Stream end | `click_behavior`, `auto_resume` |

### Patch Operations:

During streaming, the server sends incremental patches:
- **BATCH**: Apply multiple patches at once
  - `{ p: "accumulated_token_usage", v: 50 }` - Token count
  - `{ p: "quasi_status", v: "FINISHED" }` - Generation complete
- **SET**: Set a value
  - `{ p: "response/status", o: "SET", v: "FINISHED" }` - Final status
  - `{ p: "response/status", o: "SET", v: "WIP" }` - Work in progress

---

## 5. File Upload

```
1. Browser: Click attachment button -> File picker opens

2. Browser: POST /api/v0/chat/create_pow_challenge
     { target_path: "/api/v0/file/upload_file" }
   Server -> Browser: PoW challenge

3. Browser: Solves PoW, then:
   Browser -> Server: POST /api/v0/file/upload_file
     Headers: 
       Content-Type: multipart/form-data
       x-file-size: <bytes>
       x-ds-pow-response: <base64>
       x-thinking-enabled: 0
       x-model-type: default
   Server -> Browser: { id: "file-uuid", status: "PENDING", file_name, file_size, ... }

4. Browser -> Server: GET /api/v0/file/fetch_files?file_ids=<uuid>
   Server -> Browser: { files: [{ id, status: "SUCCESS", token_usage, signed_path, ... }] }

5. Browser: Displays file in input area (client-side, no API call)

6. When sending message with file:
   Browser -> Server: POST /api/v0/chat/completion
     Body: { ..., ref_file_ids: ["file-uuid"], ... }
```

### File Processing Pipeline:
- Status transitions: `PENDING` -> `SUCCESS` (or `FAILED`)
- After processing, `token_usage` shows how many tokens the file consumed
- `signed_path` is a temporary URL for file access
- `model_kind`: `NORMAL` for text files
- Files that conflict with search cannot be used simultaneously

### Supported File Types:
- Documents: pdf, doc, docx, ppt, pptx, xls, xlsx, csv, tsv, txt, md, html, json, log, xml, yaml, yml, ini, conf
- Code: Nearly all programming languages (400+ extensions)
- Images: png, jpg, jpeg, gif, webp, svg, bmp, ico, tiff, avif (text recognition only)
- Archives/Other: epub, mobi

---

## 6. Model Switching

Model switching is purely **client-side**. No API call is made.

The UI updates the local state to change `model_type`:
- `default` - Быстрый (Fast mode, default)
- `expert` - Эксперт (Expert mode)
- `vision` - Распознавание (Vision/image recognition)

When a new chat session is created or a message is sent, the current `model_type` is included in the request.

### Model Configurations (from `GET /api/v0/client/settings?scope=model`):

| Model Type | Name | Description | File Upload | Search | Character Limit |
|-----------|------|-------------|-------------|--------|-----------------|
| `default` | Быстрый | Daily conversations, instant | Yes | Yes | 2,621,440 |
| `expert` | Эксперт | Complex tasks, limited resources | No | No | 163,840 |
| `vision` | Распознавание | Image understanding (beta) | Yes (vision) | No | 2,621,440 |

### Features per model:
- **think_feature**: Deep thinking toggle (available on `default` and `vision`)
- **search_feature**: Smart search (available on `default`)
- **file_feature**: File attachment support
- **conflict_with_search**: Some file types can't coexist with search

---

## 7. Deep Thinking & Smart Search Toggles

These are client-side toggles sent as flags in the completion request:
- `thinking_enabled`: boolean (from Глубокое мышление toggle)
- `search_enabled`: boolean (from Умный поиск toggle)

The `search_feature` object in model configs determines if search is available for the current model.

---

## 8. Message Editing & Regeneration

### Edit Message:
```
Browser -> Server: POST /api/v0/chat/edit_message
  { chat_session_id, message_id, content: "edited text" }
```
After editing, the client fetches history again and may trigger a new completion.

### Regenerate:
```
Browser -> Server: POST /api/v0/chat/regenerate
  (similar to completion, regenerates last assistant response)
```

### Continue:
```
Browser -> Server: POST /api/v0/chat/continue
  (continues an incomplete or truncated response)
```

---

## 9. Chat Session Management

### Create:
```
Browser -> Server: POST /api/v0/chat_session/create  (empty body)
```
Auto-creates a session, happens on page load and when starting new chat.

### Delete:
```
Browser -> Server: POST /api/v0/chat_session/delete
  { chat_session_id: "uuid" }
```

### Delete All:
```
Browser -> Server: POST /api/v0/chat_session/delete_all  (empty body)
```

### Rename:
```
Browser -> Server: POST /api/v0/chat_session/update_title
  { chat_session_id: "uuid", title: "New name" }
```

### Pin/Unpin:
```
Browser -> Server: POST /api/v0/chat_session/update_pinned
  { chat_session_id: "uuid", pinned: true/false }
```

---

## 10. Sharing

### Create share link:
```
Browser -> Server: POST /api/v0/share/create
  { chat_session_id: "uuid" }
```

### Share list:
```
Browser -> Server: GET /api/v0/share/list
```

### Delete share:
```
Browser -> Server: POST /api/v0/share/delete
  { share_id: "uuid" }
```

### Fork shared chat:
```
Browser -> Server: POST /api/v0/share/fork
  Creates a copy of the shared chat in user's account
```

---

## 11. Search / Index

Used for conversation search:
```
Browser -> Server: POST /api/v0/index/prepare
  (prepares the search index)

Browser -> Server: POST /api/v0/index/query
  (executes a search across conversations)
```

Note: `conversation_search_enabled` setting may be false, indicating this feature is not available yet.

---

## 12. Message Feedback

```
Browser -> Server: POST /api/v0/chat/message_feedback
  { chat_session_id: "uuid", message_id: 2, feedback: "like" | "dislike" }
```

---

## 13. Export

```
Browser -> GET /api/v0/download_export_history
  (downloads chat history file)

Browser -> POST /api/v0/export_all
  (exports all user data)
```

---

## 14. Client Settings & Telemetry

### Settings fetch:
- On page load, parallel fetch for scopes: `main`, `model`, `web_upgrade`, `banner`
- Response includes `version` number for cache invalidation
- Each setting has an `id` (unique integer) and `value`

### Settings report:
```
Browser -> Server: POST /api/v0/client/settings/report
```
Sent periodically for analytics.

### Span/Tracing:
```
Browser -> Server: POST /api/v0/client/span
```
Client-side performance tracing (APM).

---

## 15. Initial Page Load Sequence

```
1. GET /api/v0/client/settings?scope=main
2. GET /api/v0/client/settings?scope=model
3. GET /api/v0/client/settings?scope=web_upgrade
4. GET /api/v0/users/current                                   (if authenticated)
5. GET /api/v0/chat_session/fetch_page?lte_cursor.pinned=false
6. GET /api/v0/client/settings?scope=banner
7. POST /api/v0/chat/create_pow_challenge                       (prefetch PoW)
8. POST /api/v0/chat_session/create                             (auto-create session)
9. GET hif-leim.deepseek.com/query                              (feature flags)
10. GET hif-dliq.deepseek.com/query                             (feature flags)
11. POST /api/v0/client/settings/report                         (analytics, repeated)
```

## 16. Common Headers Pattern

```http
authorization: Bearer <token>
x-client-locale: ru
x-client-platform: web
x-client-bundle-id: com.deepseek.chat
x-app-version: 2.0.0
x-client-version: 2.0.0
x-client-timezone-offset: <minutes>
x-ds-pow-response: <base64>  (when required)
```

The `device_id` used in login and settings is a UUID v4 persisted in
`localStorage` (NOT a SHA-512 hash – earlier drafts were wrong).
The PoW solution uses WebAssembly (`sha3_wasm_bg.wasm`, SHA-3 family) for
client-side hash computation; see [POW Challenge](./08-pow-challenge.md).
