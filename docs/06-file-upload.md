# File Upload

## Upload File

### `POST /api/v0/file/upload_file`

Upload a file to be used in chat. The request is a multipart form upload.

### Request

Content-Type: `multipart/form-data` (boundary set automatically).

Form fields:

| Field | Type | Description |
|---|---|---|
| `file` | binary | The file to upload |

### Required extra headers

`upload_file` is a **PoW-protected** endpoint. Before uploading, the client
calls `POST /api/v0/chat/create_pow_challenge` with
`{ "target_path": "/api/v0/file/upload_file" }` and includes the solved
challenge as:

| Header | Value |
|---|---|
| `x-ds-pow-response` | base64 JSON (see [POW Challenge](./08-pow-challenge.md)) |
| `x-file-size` | `<size in bytes>` |
| `x-thinking-enabled` | `0` \| `1` |
| `x-model-type` | `default` \| `expert` \| `vision` |

### Constraints

- **Max file size:** 104,857,600 bytes (100 MB)
- **Max files per message:** 50
- **Supported extensions:** 500+ extensions including:
  - Documents: `pdf`, `doc`, `docx`, `ppt`, `pptx`, `xls`, `xlsx`, `epub`, `mobi`
  - Images: `png`, `jpg`, `jpeg`, `gif`, `webp`, `svg`, `bmp`, `ico`, `tiff`
  - Text: `txt`, `md`, `csv`, `tsv`, `html`, `json`, `log`
  - Code: `js`, `ts`, `py`, `java`, `cpp`, `c`, `cs`, `go`, `rs`, `rb`, `php`, and 400+ more

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": {
      "id": "file-71fd3dad-ceb8-4f71-84c9-43c4dce6c2b7",
      "status": "PENDING",
      "file_name": "test_upload.txt",
      "from_share": false,
      "file_size": 37,
      "model_kind": "NORMAL",
      "token_usage": null,
      "error_code": null,
      "inserted_at": 1782559915.016,
      "updated_at": 1782559915.016,
      "is_image": false,
      "audit_result": null
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | File ID (prefixed with `file-`) |
| `status` | string | `PENDING` → `SUCCESS` or `FAILED` |
| `file_name` | string | Original filename |
| `file_size` | number | File size in bytes |
| `model_kind` | string | `NORMAL` or `R1` |
| `token_usage` | number\|null | Token count after processing |
| `is_image` | boolean | Whether the file is an image |

---

## Fetch Files Info

### `GET /api/v0/file/fetch_files`

Get information about uploaded files.

### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `file_ids` | string | Comma-separated file IDs |

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": {
      "files": [
        {
          "id": "file-71fd3dad-ceb8-4f71-84c9-43c4dce6c2b7",
          "status": "SUCCESS",
          "file_name": "test_upload.txt",
          "from_share": false,
          "file_size": 37,
          "model_kind": "NORMAL",
          "token_usage": 8,
          "error_code": null,
          "inserted_at": 1782559915.016,
          "updated_at": 1782559917.0,
          "signed_path": "/file?file_id=...&state=...",
          "is_image": false,
          "audit_result": null
        }
      ]
    }
  }
}
```

---

## File Processing Flow

1. **Upload** → `POST /api/v0/file/upload_file`
   - Returns `id` and `status: "PENDING"`
2. **Poll** → `GET /api/v0/file/fetch_files?file_ids=<id>`
   - Wait for `status: "SUCCESS"` and `token_usage` to be set
3. **Use** → Include `file_id` in `ref_file_ids` array of completion request
4. **Access** → Use `signed_path` to download the file content

---

## File Token Usage

Each file consumes tokens based on its content:

- Text files: approximately 1 token per ~4 characters
- Images: varies based on resolution and detail level

The `token_usage` field shows how many tokens the file consumes in the conversation context.

### Token Limits

| Mode | Token Limit |
|------|-------------|
| Normal (default) | 890,880 |
| Expert | N/A (no file support) |
| Vision | 890,880 |
