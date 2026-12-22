# Viora Email Service — Cloudflare Workers + Brevo

Transactional email gateway for `https://cviora.online`. The existing FastAPI contract is retained for the original routes. The Worker renders branded HTML and plain-text messages and submits them to Brevo.

## Included endpoints

All POST routes require `Authorization: Bearer <INTERNAL_API_KEY>` and JSON content type.

| Route | Required JSON | Purpose |
|---|---|---|
| `POST /v1/email/verification` | `to`, `verificationUrl`; optional `name` | Verify account email |
| `POST /v1/email/welcome` | `to`; optional `name`, `loginUrl` | Welcome |
| `POST /v1/email/password-reset` | `to`, `resetUrl`; optional `name` | Password reset |
| `POST /v1/email/sign-in-alert` | `to`; optional `name`, `details`, `loginUrl` | New sign-in alert |
| `POST /v1/email/password-changed` | `to`; optional `name` | Password changed notice |
| `POST /v1/email/email-changed` | `to`, `oldEmail`, `newEmail`; optional `name` | Email address changed notice |
| `POST /v1/email/maintenance` | `to`, `message`; optional `name`, `title`, `scheduledAt` | Planned maintenance notice |
| `POST /v1/email/service-restored` | `to`; optional `name`, `title`, `message` | Service restoration notice |
| `GET /health` | none | Health check |

Success response remains `{"accepted":true,"requestId":"..."}`. A 200 response means Brevo accepted the message, not that the receiving mailbox delivered it. Check Brevo Transactional Logs for delivery status.

## Brand image

`assets/viora-icon.png` is the 128×128 PNG converted from the supplied `favicon.svg`. Wrangler deploys this file as a public static asset at:

`https://<your-worker-hostname>/viora-icon.png`

The email template builds this absolute image URL from the incoming Worker hostname, so there is no separate website upload step and no hard-coded `cviora.online` asset URL. The original SVG remains the source asset. You can override the image host by setting the optional `EMAIL_LOGO_URL` variable to another publicly accessible HTTPS PNG URL. A text-based V fallback is rendered if no valid logo URL is configured.

## Brevo setup

1. Authenticate `cviora.online` in Brevo and publish the exact DNS records Brevo provides. Preserve existing MX records and merge SPF mechanisms rather than publishing multiple SPF records.
2. Verify `noreply@cviora.online` (or change `MAIL_FROM` to a verified sender).
3. Create a Brevo API key with transactional email sending permission.

## Deploy (Windows PowerShell)

Requirements: Node.js 20+ and npm.

```powershell
cd path\to\viora-email-worker
npm install
npx wrangler login
npx wrangler secret put INTERNAL_API_KEY
npx wrangler secret put BREVO_API_KEY
npx wrangler deploy
```

Generate a long internal key in PowerShell:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$INTERNAL_API_KEY = -join ($bytes | ForEach-Object { $_.ToString('x2') })
$INTERNAL_API_KEY
```

Use the exact same value for the Worker secret `INTERNAL_API_KEY` and FastAPI's `EMAIL_SERVICE_API_KEY`. Keep `BREVO_API_KEY` only in the Worker. Do not commit either secret.

The public non-secret settings are in `wrangler.jsonc`: `BRAND_NAME`, `APP_BASE_URL`, `MAIL_FROM`, `SUPPORT_EMAIL`, and `EMAIL_LOGO_URL`.

## FastAPI configuration

Keep the existing settings and original payloads unchanged:

```env
EMAIL_SERVICE_URL=https://viora-email-service.<your-workers-subdomain>.workers.dev
EMAIL_SERVICE_API_KEY=<same-value-as-INTERNAL_API_KEY>
```

Do not put `BREVO_API_KEY` in FastAPI. The Worker does not create or validate account tokens. FastAPI remains responsible for generating tokens, storing token hashes, expiry, and one-time-use validation.

## Test

After deploy, copy the Worker URL printed by Wrangler:

```powershell
$WORKER_URL = "https://viora-email-service.<your-workers-subdomain>.workers.dev"
Invoke-RestMethod "$WORKER_URL/health"
```

Send a test message to an inbox you control (replace values):

```powershell
$headers = @{ Authorization = "Bearer <INTERNAL_API_KEY>" }
$body = @{ to = "you@example.com"; name = "Test User"; verificationUrl = "https://cviora.online/verify?token=test-only" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$WORKER_URL/v1/email/verification" -Headers $headers -ContentType "application/json" -Body $body
```

The test token is not valid for account verification. Use a real application-generated token only in a real flow.

## Local development

```powershell
Copy-Item .dev.vars.example .dev.vars
# Edit .dev.vars with test secrets, then:
npm run dev
```

`.dev.vars` is ignored by Git. Tail production logs with `npx wrangler tail`. Logs intentionally omit recipient addresses, email bodies, and security tokens.

## FastAPI integration examples for added routes

```json
{ "to": "user@example.com", "name": "Alex" }
```

Use that payload for `/v1/email/password-changed`.

```json
{ "to": "old-address@example.com", "name": "Alex", "oldEmail": "old-address@example.com", "newEmail": "new-address@example.com" }
```

Use that payload for `/v1/email/email-changed`. Send to the address that should receive the security notification (typically the previous address, subject to your account-change policy).

```json
{ "to": "user@example.com", "title": "Scheduled maintenance", "message": "Viora will be temporarily unavailable while we perform maintenance.", "scheduledAt": "Saturday, 01:00–02:00 UTC" }
```

Use that payload for `/v1/email/maintenance`.

```json
{ "to": "user@example.com", "title": "Service restored", "message": "The service interruption has been resolved." }
```

Use that payload for `/v1/email/service-restored`.

For a maintenance/restoration announcement sent to many users, have FastAPI iterate over eligible recipients and call this endpoint per recipient, or implement a separately authenticated bulk endpoint with rate limiting and batching. Do not expose a public broadcast endpoint.

## Deployment and billing alert endpoints

The Worker also exposes three dedicated operational alert routes:

- `POST /v1/email/deployment-success`
- `POST /v1/email/deployment-failure`
- `POST /v1/email/billing-threshold`

See `FASTAPI_INTEGRATION.md` for request examples and validation rules, and
`viora-email-openapi.yaml` for the complete OpenAPI contract. The reusable
FastAPI-side async client is included as `viora_email_client.py`.

These are separate templates and must not be sent through the maintenance or
service-restored endpoints. FastAPI is responsible for deciding when to alert,
recipient selection, and duplicate suppression.


## Viora logo in outgoing emails

Every HTML email uses `assets/viora-icon.png` as the Viora brand mark in the header.
Cloudflare Workers static assets publish it at `/viora-icon.png`; the Worker places
that absolute HTTPS URL in the email's image tag. You can override the URL with the
Worker secret/variable `EMAIL_LOGO_URL` if you later host the favicon elsewhere.
The image is part of the email body; mailbox sender avatars are controlled separately
by the recipient's email provider and sender-domain profile settings.
