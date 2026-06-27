# deep-reverse

Reverse-engineered HTTP API specification for **chat.deepseek.com**, verified
against live traffic on 2026-06-27 with a real account.

This is a merge of two earlier reverse-engineering drafts (`deep-reverse`
v1 and `deep-reverse-v2`). The original v1 is preserved under [`.old/`](./.old).

## Layout

```
docs/        – human-readable endpoint & flow documentation (start here)
schemas/     – JSON Schema (draft-07) for request/response bodies
types/       – TypeScript type definitions, modular per domain
scripts/     – runnable SDK + capture/analysis utilities (bun)
.old/        – the original v1 draft, kept for reference
```

## Documentation index

- [Overview](./docs/00-overview.md) – base URL, headers, envelope, corrections table
- [Common](./docs/01-common.md) – device id, pagination, PoW overview, errors
- [Authentication](./docs/02-authentication.md)
- [Client Settings](./docs/03-client-settings.md)
- [Chat Sessions](./docs/04-chat-sessions.md)
- [Chat Completion](./docs/05-chat-completion.md) – the SSE endpoint
- [File Upload](./docs/06-file-upload.md)
- [Share](./docs/07-share.md)
- [POW Challenge](./docs/08-pow-challenge.md) – DeepSeekHashV1 / WASM
- [SSE Protocol](./docs/09-sse-protocol.md)
- [Model Switching](./docs/10-model-switching.md)
- [Search / Index](./docs/11-search-index.md)
- [Export](./docs/12-export.md)
- [Feature Flags & Telemetry](./docs/13-feature-flags-telemetry.md)
- [Scenarios](./docs/15-scenarios.md) – 16 end-to-end flows
- [Page Load Sequence](./docs/16-page-load-sequence.md)

## Scripts

```bash
bun install

# Log in (writes .env with DEEPSEEK_TOKEN / DEEPSEEK_DEVICE_ID)
DEEPSEEK_EMAIL=... DEEPSEEK_PASSWORD=... bun run login

bun run sessions list
bun run chat "Hello, how are you?"
bun run upload ./test-upload.txt
```

`capture.ts` / `analyze.ts` re-capture live traffic via Playwright and emit a
markdown endpoint report — useful for refreshing the spec when DeepSeek ships
changes.

## Verification status

Fields confirmed against live traffic (2026-06-27):

- `device_id` is a UUID v4 (not a hash, not base64 random)
- PoW uses `DeepSeekHashV1` via `sha3_wasm_bg.<hash>.wasm` (SHA-3 family,
  not SHA-256 — the exact construction still needs WASM decompilation)
- `TitleType` ∈ { `WIP`, `SYSTEM`, `USER` } (earlier `MANUAL` / `FIXED` were wrong)
- `FragmentType` ∈ { `REQUEST`, `RESPONSE`, `THINK` } (not `THINKING`)
- `share/create` requires `{ chat_session_id, message_ids: number[] }`
- `users/settings` returns `{ training_allowed: boolean }`
- `client/settings/report` body is `{ settings_ids, did, sso_id }`
- Thinking SSE flow: THINK fragment → `elapsed_secs` SET → RESPONSE fragment
- `share/list` requires `count` query param; `share/content` is public

## Caveats

- `solvePow` in `scripts/client.ts` spins up the official wasm-bindgen worker
  from `fe-static.deepseek.com/.../37627.<hash>.js` and posts
  `pow-challenge` messages to it – verified end-to-end against live traffic
  (returns the same nonce the site itself produces). It needs network access
  to fetch the worker bundle on first use; the bundle URL is hardcoded and
  will break if DeepSeek rotates the hash. Mirror the bundle locally for
  production use.
- `MessageStatus.ABORTED` is referenced by the web client but not captured
  directly; `FAILED` / `CANCELLED` from v1 are unverified and omitted.
- `index/*`, `export_all`, `wechat_js_sdk_signature`, `client/span` bodies are
  inferred from the v1 draft / client behaviour; live bodies not captured.
