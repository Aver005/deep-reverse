# POW Challenge

DeepSeek uses a Proof-of-Work (POW) challenge system to prevent abuse.

## Create POW Challenge

### `POST /api/v0/chat/create_pow_challenge`

Request a POW challenge before sending a chat completion.

### Request

```json
{
  "target_path": "/api/v0/chat/completion"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target_path` | string | Yes | The API endpoint to generate challenge for |

### Response

```json
{
  "code": 0,
  "msg": "",
  "data": {
    "biz_code": 0,
    "biz_msg": "",
    "biz_data": {
      "challenge": {
        "algorithm": "DeepSeekHashV1",
        "challenge": "777d6bd59b084f006d226501b37b73b0615dea1862663e34859bd72784b8b66c",
        "salt": "3da9d82774b81ee1a7bc",
        "signature": "8c40caa4c5fe700249472ff840844dc4d30a0074a7bfc5de866731cdb66242e0",
        "difficulty": 144000,
        "expire_at": 1782560140174,
        "expire_after": 300000,
        "target_path": "/api/v0/chat/completion"
      }
    }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `algorithm` | string | Always `DeepSeekHashV1` |
| `challenge` | string | Hex-encoded challenge string |
| `salt` | string | Hex-encoded salt |
| `signature` | string | Hex-encoded signature |
| `difficulty` | number | Mining difficulty (number of leading zeros required) |
| `expire_at` | number | Expiration timestamp (ms) |
| `expire_after` | number | TTL in ms (300000 = 5 minutes) |
| `target_path` | string | Target endpoint |

---

## Solving POW Challenge

The client must solve the challenge by finding a nonce that produces a hash
satisfying the difficulty target.

### Algorithm: DeepSeekHashV1

The server advertises `algorithm: "DeepSeekHashV1"`. The web client solves it
with a WebAssembly module fetched from the static CDN:

```
https://fe-static.deepseek.com/chat/static/sha3_wasm_bg.7b9ca65ddd.wasm
```

The name and WASM dependency indicate a **SHA-3 family** construction, not
plain SHA-256. The exact preimage layout is handled inside the wasm-bindgen
worker; the worker builds the input prefix as `salt + "_" + signature + "_"`
and calls `wasm_solve(challenge, prefix, difficulty)`, returning a nonce
that satisfies the difficulty target.

## Solving PoW programmatically

`scripts/client.ts` ships a working `solvePow(challenge)` that spins up a
Web Worker from the official bundle (`37627.<hash>.js`) and posts a
`pow-challenge` message; the worker replies with a `pow-answer` carrying the
nonce. This is the same code path the website uses and was verified against
live traffic (2026-06-27): for a challenge with `difficulty: 144000`, the
solver returned `answer: 39631`, matching what the site itself sent in the
`x-ds-pow-response` header.

> A naive `WebAssembly.instantiate(wasmFile)` in the main thread does NOT
> work – wasm-bindgen requires its JS glue (`v()` initialiser in the
> `37627` bundle) to set up `__wbindgen_export_0` (the allocator) before
> `wasm_solve` will run its mining loop. Reuse the worker bundle instead.

### Solution Header

Once solved, the solution is sent as a base64-encoded JSON in the `x-ds-pow-response` header:

```json
{
  "algorithm": "DeepSeekHashV1",
  "challenge": "777d6bd59b084f006d226501b37b73b0615dea1862663e34859bd72784b8b66c",
  "salt": "3da9d82774b81ee1a7bc",
  "answer": 129045,
  "signature": "8c40caa4c5fe700249472ff840844dc4d30a0074a7bfc5de866731cdb66242e0",
  "target_path": "/api/v0/chat/completion"
}
```

The `answer` field is the nonce that solves the challenge.

---

## Flow

1. Before sending a chat completion, request a POW challenge
2. Solve the challenge client-side (mining)
3. Include the solution in `x-ds-pow-response` header
4. If challenge expires, request a new one

---

## Prefetching

The client can prefetch POW challenges to reduce latency:

- `pow_prefetch`: Enable/disable prefetch (default: `true`)
- `pow_prefetch_count`: Number of challenges to prefetch (default: `1`)

The client may pre-solve challenges before the user sends a message.
