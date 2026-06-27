# Export

## Download History Export

### `GET /api/v0/download_export_history`

Download a previously-generated chat history export. Returns a binary file
(content-type varies, e.g. `application/zip`); not JSON.

## Export All Data

### `POST /api/v0/export_all`

Trigger an export of all user data (GDPR-style data export). Body is empty.

Response shape is not fully verified – likely returns a job reference or
empty `biz_data` with the export delivered asynchronously / via email.
