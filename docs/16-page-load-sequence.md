# Page Load Sequence

Observed request order when loading `https://chat.deepseek.com/` while
authenticated (captured 2026-06-27, web client v2.0.0):

```
 1. GET /api/v0/client/settings?did=<uuid>&scope=main
 2. GET /api/v0/client/settings?did=<uuid>&scope=model
 3. GET /api/v0/client/settings?did=<uuid>&scope=web_upgrade
 4. GET /api/v0/users/current                                  (if authenticated)
 5. GET /api/v0/chat_session/fetch_page?lte_cursor.pinned=false
 6. GET /api/v0/client/settings?did=<uuid>&scope=banner
 7. POST /api/v0/chat/create_pow_challenge                      (prefetch PoW)
 8. POST /api/v0/chat_session/create                            (auto-create)
 9. GET https://hif-leim.deepseek.com/query                     (feature flags)
10. GET https://hif-dliq.deepseek.com/query                     (feature flags)
11. GET https://fe-static.deepseek.com/chat/static/sha3_wasm_bg.<hash>.wasm
12. POST /api/v0/client/settings/report                         (analytics)
```

Notes:

- Steps 1–3 fire in parallel on the very first paint.
- Step 4 only runs if a token is present in `localStorage`; otherwise the
  client redirects to `/sign_in`.
- Step 7 prefetches a PoW challenge so that the user's first message isn't
  delayed by mining (controlled by `pow_prefetch` / `pow_prefetch_count` in
  `main` settings).
- Step 8 auto-creates a fresh empty session (the "Новый чат" state).
- The WASM module (step 11) is what actually solves PoW challenges in the
  browser; it is loaded lazily.
- `gator.volces.com` and `apmplus.volces.com` telemetry pings are interleaved
  throughout (omitted above).
