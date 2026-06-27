# Chat Completion

## Send Message

### `POST /api/v0/chat/completion`

Send a message and receive a streaming response via Server-Sent Events (SSE).

### Request

```json
{
  "chat_session_id": "ea5e5da0-ae38-47c9-996e-29605fbb24d0",
  "parent_message_id": null,
  "model_type": "default",
  "prompt": "Hello, how are you?",
  "ref_file_ids": ["file-71fd3dad-ceb8-4f71-84c9-43c4dce6c2b7"],
  "thinking_enabled": false,
  "search_enabled": true,
  "action": null,
  "preempt": false
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chat_session_id` | UUID | Yes | Target chat session |
| `parent_message_id` | number\|null | Yes | Parent message ID (null for first message) |
| `model_type` | string\|null | Yes | `default`, `expert`, `vision`, or `null` |
| `prompt` | string | Yes | User message text |
| `ref_file_ids` | string[] | Yes | Attached file IDs |
| `thinking_enabled` | boolean | Yes | Enable deep thinking mode |
| `search_enabled` | boolean | Yes | Enable web search |
| `action` | string\|null | Yes | `null`, `regenerate`, `edit`, `continue` |
| `preempt` | boolean | Yes | Preempt current generation |

### Response (SSE Stream)

The response is a `text/event-stream` with the following events:

#### 1. Ready Event

```json
event: ready
data: {"request_message_id":1,"response_message_id":2,"model_type":"default"}
```

#### 2. Update Session Event

```json
event: update_session
data: {"updated_at":1782559841.150}
```

#### 3. Response Initial (with fragments)

```json
data: {"v":{"response":{"message_id":2,"parent_id":1,"model":"","role":"ASSISTANT","thinking_enabled":false,"ban_edit":false,"ban_regenerate":false,"status":"WIP","incomplete_message":null,"accumulated_token_usage":0,"feedback":null,"inserted_at":1782559841.139,"search_enabled":true,"fragments":[{"id":2,"type":"RESPONSE","content":"H","references":[],"stage_id":1}],"conversation_mode":"DEFAULT","has_pending_fragment":false,"auto_continue":false,"search_triggered":false}}}
```

#### 4. Content Append (streaming tokens)

```json
data: {"p":"response/fragments/-1/content","o":"APPEND","v":"ello"}
data: {"v":"!"}
data: {"v":" How"}
data: {"v":" can"}
data: {"v":" I"}
data: {"v":" help"}
data: {"v":"?"}
```

#### 5. Fragment Append (new fragment)

```json
data: {"p":"response/fragments","o":"APPEND","v":[{"id":3,"type":"RESPONSE","content":"N","references":[],"stage_id":1}]}
```

#### 6. Status Update (batch)

```json
data: {"p":"response","o":"BATCH","v":[{"p":"accumulated_token_usage","v":124},{"p":"quasi_status","v":"FINISHED"}]}
```

#### 7. Status Set

```json
data: {"p":"response/status","o":"SET","v":"FINISHED"}
```

#### 8. Title Event (auto-generated title)

```json
event: title
data: {"content":"Hello Chat"}
```

#### 9. Close Event

```json
event: close
data: {"click_behavior":"none","auto_resume":false}
```

---

## Thinking Mode

When `thinking_enabled: true`, the response includes a `THINK` fragment before the response:

```json
data: {"v":{"response":{"fragments":[{"id":2,"type":"THINK","content":"Let me think about...","elapsed_secs":null,...}]}}}
```

After thinking completes, an `elapsed_secs` is added:

```json
data: {"p":"response/fragments/-1/elapsed_secs","o":"SET","v":2.048}
```

Then a new `RESPONSE` fragment is appended:

```json
data: {"p":"response/fragments","o":"APPEND","v":[{"id":3,"type":"RESPONSE","content":"Here's my answer..."}]}
```

---

## Stop Generation

To stop an in-progress generation, the client likely sends a request to abort the SSE stream. The exact endpoint is not yet confirmed but would use:

```json
{
  "chat_session_id": "...",
  "message_id": 2
}
```

---

## Regenerate Response

To regenerate a response, send a completion with `action: "regenerate"`:

```json
{
  "chat_session_id": "...",
  "parent_message_id": 1,
  "model_type": "default",
  "prompt": "original prompt",
  "ref_file_ids": [],
  "thinking_enabled": false,
  "search_enabled": true,
  "action": "regenerate",
  "preempt": false
}
```

---

## Edit Message

To edit a previously sent message, send a completion with `action: "edit"`:

```json
{
  "chat_session_id": "...",
  "message_id": 1,
  "prompt": "edited prompt text",
  "ref_file_ids": [],
  "thinking_enabled": false,
  "search_enabled": true
}
```
