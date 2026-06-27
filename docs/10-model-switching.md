# Model Switching

Switching between models (Быстрый / Эксперт / Распознавание, i.e.
`default` / `expert` / `vision`) is **purely client-side** – no API call is
made. The UI updates local state and includes the chosen `model_type` in
subsequent `chat_session/create` and `chat/completion` requests.

## Model Configurations

Source: `GET /api/v0/client/settings?scope=model` (see
[Client Settings](./03-client-settings.md)).

| `model_type` | Name (ru) | Files | Search | Thinking | Char limit |
|---|---|---|---|---|---|
| `default` | Быстрый | ✅ | ✅ | ✅ | 2,621,440 |
| `expert`  | Эксперт | ❌ | ❌ | ✅ | 163,840 |
| `vision`  | Распознавание | ✅ (vision) | ❌ | ✅ | 2,621,440 |

## Per-feature objects

Each model config carries feature-flag objects:

- `think_feature` – deep thinking toggle (available on `default` and `vision`)
- `search_feature` – smart search (available on `default`)
- `file_feature` – file attachment support (see below); `null` on `expert`
- `regenerate_options` – regenerate variants; `null` when unavailable

### `file_feature`

```json
{
  "token_limit": 890880,
  "token_limit_with_thinking": 890880,
  "max_input_file_count": 50,
  "max_upload_file_size": 104857600,
  "support_file_exts": ["pdf", "png", ...],
  "conflict_with_search": false,
  "vision": false,
  "enable_thumbnail": false
}
```

`conflict_with_search: true` means files and search cannot be used in the
same message.

## Toggles in the completion request

The UI toggles map to two boolean fields on `POST /api/v0/chat/completion`:

- `thinking_enabled` – "Глубокое мышление" toggle
- `search_enabled` – "Умный поиск" toggle

Their availability is gated by `think_feature` / `search_feature` on the
current model.
