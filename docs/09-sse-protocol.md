# SSE Protocol

The chat completion endpoint uses Server-Sent Events (SSE) for streaming responses.

## Event Types

### Named Events

| Event | Description |
|-------|-------------|
| `ready` | Response initialization with message IDs |
| `update_session` | Session timestamp update |
| `title` | Auto-generated chat title |
| `close` | Stream completion signal |

### Unnamed Events (data only)

These events have no `event:` field, only `data:`:

| Pattern | Description |
|---------|-------------|
| Response object | Initial response with fragments |
| Content append | Token-by-token content streaming |
| Fragment append | New fragment added |
| Batch update | Multiple field updates |
| Status set | Response status change |

---

## Event Structure

### Ready Event

```json
event: ready
data: {"request_message_id":1,"response_message_id":2,"model_type":"default"}
```

Initializes the response with:
- `request_message_id`: The user message ID
- `response_message_id`: The assistant message ID
- `model_type`: Model used for response

### Update Session Event

```json
event: update_session
data: {"updated_at":1782559841.150}
```

Updates the session's `updated_at` timestamp.

### Response Object

```json
data: {"v":{"response":{...}}}
```

Contains the full response object with:
- Message metadata (id, role, status)
- Fragments array
- Token usage
- Flags (thinking_enabled, search_enabled, etc.)

### Content Append

```json
data: {"p":"response/fragments/-1/content","o":"APPEND","v":"token"}
data: {"v":"another token"}
```

Stream tokens one by one. The first in a fragment includes the path `p` and operation `o: "APPEND"`. Subsequent tokens only include `v`.

### Fragment Append

```json
data: {"p":"response/fragments","o":"APPEND","v":[{"id":3,"type":"RESPONSE","content":"N","references":[],"stage_id":1}]}
```

Adds a new fragment to the response.

### Batch Update

```json
data: {"p":"response","o":"BATCH","v":[{"p":"accumulated_token_usage","v":124},{"p":"quasi_status","v":"FINISHED"}]}
```

Updates multiple fields at once.

### Status Set

```json
data: {"p":"response/status","o":"SET","v":"FINISHED"}
```

Sets the response status.

### Title Event

```json
event: title
data: {"content":"Generated Chat Title"}
```

Auto-generated title for the chat session.

### Close Event

```json
event: close
data: {"click_behavior":"none","auto_resume":false}
```

Signals the end of the stream.

---

## Response Status Flow

```
WIP → FINISHED        (normal completion)
WIP → ABORTED         (stopped by user)
```

The `BATCH` event also sets a sibling field `quasi_status`:

```json
data: {"p":"response","o":"BATCH","v":[{"p":"accumulated_token_usage","v":49},{"p":"quasi_status","v":"FINISHED"}]}
```

`quasi_status` mirrors `status` and is set slightly before the final
`response/status` SET.

---

## Fragment Types

| Type | Description |
|------|-------------|
| `REQUEST` | User prompt content (stored on USER messages, returned by `history_messages` and `share/content`) |
| `THINK` | Deep thinking trace (when `thinking_enabled: true`, on ASSISTANT messages) |
| `RESPONSE` | Assistant answer content |

> Note: an earlier draft used `THINKING`; the real value is `THINK`.

---

## Thinking Mode

When thinking is enabled:

1. First fragment is `THINK` type
2. After thinking completes, `elapsed_secs` is set
3. Then `RESPONSE` fragment is appended
4. Content streams in `RESPONSE` fragment

```
THINK fragment → elapsed_secs set → RESPONSE fragment → content tokens → FINISHED
```

---

## Parsing Example

```typescript
const eventSource = new EventSource(url);

eventSource.addEventListener('ready', (e) => {
  const data = JSON.parse(e.data);
  console.log('Response ID:', data.response_message_id);
});

eventSource.addEventListener('message', (e) => {
  const data = JSON.parse(e.data);
  
  if (data.p === 'response/fragments/-1/content' && data.o === 'APPEND') {
    process.stdout.write(data.v);
  } else if (data.v?.response) {
    // Initial response object
    console.log('Status:', data.v.response.status);
  }
});

eventSource.addEventListener('close', () => {
  eventSource.close();
});
```
