# Client Settings

## Get Settings

### `GET /api/v0/client/settings`

Retrieve client configuration by scope.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `did` | string | Yes | Device ID |
| `scope` | string | Yes | Settings scope: `main`, `model`, `web_upgrade`, `banner` |

### Scopes

#### `main` - Main Settings

Contains general client configuration:

- `sse_auto_resume_timeout` (3000ms) - Auto-resume timeout for SSE connections
- `chat_hcaptcha` (true) - Whether hCaptcha is enabled
- `launch_clean_session_interval_seconds` (21600s = 6h) - Session cleanup interval
- `completion_request_timeout_ms` (60000ms) - Completion request timeout
- `edit_request_timeout_ms` (60000ms) - Edit request timeout
- `regenerate_request_timeout_ms` (60000ms) - Regenerate request timeout
- `normal_history_and_file_token_limit` (890880) - Token limit for normal mode
- `r1_history_and_file_token_limit` (890880) - Token limit for R1 mode
- `pow_prefetch` (true) - POW challenge prefetch enabled
- `pow_prefetch_count` (1) - Number of POW challenges to prefetch
- `search_state_on_launch` ("on") - Search state when launching
- `search_state_on_manually_created_chat` ("keep") - Search state for manual chats
- `search_state_on_automatically_created_chat` ("on") - Search state for auto chats
- `search_state_trigger` - Search trigger configuration
- `allow_file_with_search` (true) - Allow files with search enabled
- `conversation_search_enabled` (false) - Conversation search enabled
- `picture_compress_format` ("webp") - Image compression format
- `photo_picker_compress_ratio` (0.8) - Image compression ratio

#### `model` - Model Configurations

Returns available models and their configurations:

```json
{
  "version": 52,
  "settings": {
    "model_configs": {
      "id": 955868413,
      "value": [
        {
          "model_type": "default",
          "name": "Quick",
          "description": "Suitable for everyday dialogues, instant response",
          "welcome_msg": "Quick mode",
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
          "file_feature": {
            "token_limit": 890880,
            "token_limit_with_thinking": 890880,
            "max_input_file_count": 50,
            "max_upload_file_size": 104857600,
            "support_file_exts": ["pdf", "png", "jpg", ...],
            "conflict_with_search": false,
            "vision": false,
            "enable_thumbnail": false
          },
          "tips": {
            "upload_panel_hint": "Text recognition only"
          }
        },
        {
          "model_type": "expert",
          "name": "Expert",
          "description": "For complex tasks, limited resources, no search or file upload",
          "is_default": false,
          "enabled": true,
          "switchable": true,
          "file_feature": null,
          "search_feature": null
        },
        {
          "model_type": "vision",
          "name": "Recognition",
          "description": "Image understanding (beta)",
          "is_default": false,
          "enabled": true,
          "switchable": false,
          "file_feature": { ... },
          "search_feature": null
        }
      ]
    }
  }
}
```

**Available Models:**

| Model Type | Name | Files | Search | Thinking |
|------------|------|-------|--------|----------|
| `default` | Quick | ✅ | ✅ | ✅ |
| `expert` | Expert | ❌ | ❌ | ✅ |
| `vision` | Recognition | ✅ | ❌ | ✅ |

---

## Report Settings

### `POST /api/v0/client/settings/report`

Report current settings state to the server.

### Request

```json
{
  "settings_ids": [993773936, 559384626, 1914233287, 1640113473],
  "did": "device-id-string",
  "sso_id": "37a38048-2a81-470b-8e96-56d8136faaa1"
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
