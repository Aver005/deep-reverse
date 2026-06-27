# Feature Flags & Telemetry

## Feature Flag Services

On page load the client queries two feature-flag hosts:

| URL | Purpose |
|---|---|
| `https://hif-leim.deepseek.com/query` | Encrypted feature flags (set A) |
| `https://hif-dliq.deepseek.com/query` | Encrypted feature flags (set B) |

Responses are opaque encrypted blobs. On subsequent API calls the client
echoes the last received blob back via the request headers:

```
x-hif-leim: <blob>.<key>
x-hif-dliq: <blob>.<key>
```

The server uses these to segment features / run experiments. Clients cannot
decode the blobs without the server-side key.

## Client Settings Report

### `POST /api/v0/client/settings/report`

Analytics ping – reports which setting IDs the client currently holds.

### Request

```json
{
  "settings_ids": [1901136341, 1806834993, /* ... */],
  "did": "c4a28e56-20d1-4938-bff7-2ad72ace54ae",
  "sso_id": "37a38048-2a81-470b-8e96-56d8136faaa1"
}
```

`sso_id` is the same value as `User.id`. Sent periodically on page load and
on settings change.

### Response

`biz_data` is `""` (empty string).

## Client Span (APM)

### `POST /api/v0/client/span`

Client-side performance tracing span. Body is opaque (produced by the
browser APM SDK, `apmplus.volces.com`). `biz_data` is empty.

## WeChat JS SDK Signature

### `POST /api/v0/client/wechat_js_sdk_signature`

Used by the WeChat-embedded variant of the client to sign URLs for the
WeChat JSSDK.

### Request

```json
{ "url": "https://chat.deepseek.com/..." }
```

### Response

```json
{ "biz_data": { "signature": "...", "timestamp": 1782562404, "noncestr": "...", "appid": "..." } }
```

## External Telemetry Hosts

Observed on page load (not `chat.deepseek.com`):

- `gator.volces.com` – event analytics (`/list`, `/profile/list`)
- `apmplus.volces.com` – APM / performance monitoring
