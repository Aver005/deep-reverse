# Common

Shared conventions for every endpoint.

## Envelope

See [Overview](./00-overview.md#response-envelope). Every JSON response is:

```json
{ "code": 0, "msg": "", "data": { "biz_code": 0, "biz_msg": "", "biz_data": {} } }
```

## Headers

See [Overview](./00-overview.md#common-request-headers).

## Device ID

`device_id` is a **UUID v4** string (e.g. `c4a28e56-20d1-4938-bff7-2ad72ace54ae`)
generated once by the client and persisted in `localStorage`. It is sent:

- as the `did` query parameter to `GET /api/v0/client/settings`,
- as the `device_id` field in `POST /api/v0/users/login`,
- as the `did` field in `POST /api/v0/client/settings/report`.

It is **not** a SHA-512 hash of a fingerprint and **not** a base64 random blob
(both earlier hypotheses were disproved by live traffic).

## Pagination

List endpoints (`chat_session/fetch_page`, `share/list`) use cursor pagination:

- `chat_session/fetch_page`:
  - `lte_cursor.pinned` (bool) – filter by pin status
  - `lte_cursor.updated_at` (number) – cursor
  - `lte_cursor.id` (string) – cursor
  - Response: `{ chat_sessions: [...], has_more: boolean }`
- `share/list`:
  - `count` (number, **required**) – page size; the server rejects the
    request without it (`{"detail":[{"loc":"query.count"}]}`)
  - Response: `{ shares: [...], has_more: boolean }`

## Proof-of-Work (overview)

Some endpoints require a solved PoW challenge, sent as the base64-encoded JSON
`x-ds-pow-response` header. Confirmed protected paths:

- `/api/v0/chat/completion`
- `/api/v0/file/upload_file`

The algorithm is `DeepSeekHashV1` (SHA-3 family, implemented in
`sha3_wasm_bg.<hash>.wasm`). Full details in [POW Challenge](./08-pow-challenge.md).

## Timestamps

All timestamps are fractional seconds since the Unix epoch (e.g.
`1782559850.066`). Exceptions: PoW `expire_at` / `expire_after` are
milliseconds.

## Error Handling

- HTTP 200 with `code != 0` or `biz_code != 0`: application-level error; check
  `msg` / `biz_msg`.
- HTTP 4xx with `{"detail":[{"loc":"<field>"}]}`: validation error (FastAPI /
  Pydantic style), e.g. missing `count` on `share/list`.
- HTTP 5xx: server error.
