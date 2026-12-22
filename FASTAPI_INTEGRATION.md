# FastAPI integration (unchanged)

The Worker has been switched from Cloudflare Email Sending to Brevo, but the FastAPI-facing interface has intentionally not changed. Keep your existing backend URL, bearer authentication, endpoint paths, and JSON payloads.

FastAPI environment:

```env
EMAIL_SERVICE_URL=https://viora-email-service.<your-workers-subdomain>.workers.dev
EMAIL_SERVICE_API_KEY=<same-value-as-INTERNAL_API_KEY>
```

Do **not** put `BREVO_API_KEY` in FastAPI. It is configured as a secret on the Cloudflare Worker.

Existing routes and payloads:

- `POST /v1/email/verification`: `{"to":"...","name":"...","verificationUrl":"https://..."}`
- `POST /v1/email/welcome`: `{"to":"...","name":"...","loginUrl":"https://..."}` (`loginUrl` optional)
- `POST /v1/email/password-reset`: `{"to":"...","name":"...","resetUrl":"https://..."}`
- `POST /v1/email/sign-in-alert`: `{"to":"...","name":"...","details":"...","loginUrl":"https://..."}` (`details` and `loginUrl` optional)

All requests use:

```http
Authorization: Bearer <EMAIL_SERVICE_API_KEY>
Content-Type: application/json
```

Successful response remains:

```json
{"accepted":true,"requestId":"<uuid>"}
```

The Worker returns HTTP 502 with `{"error":"email_delivery_failed","requestId":"<uuid>"}` when Brevo rejects the send or cannot be reached. HTTP 200 means Brevo accepted the message for processing; inspect Brevo Transactional Logs for final delivery status.

Do not change FastAPI's token generation, token persistence, expiration, or validation. Those responsibilities remain in the main application.


## Operational and billing alert endpoints

These endpoints are separate from maintenance/service-restoration notifications. They use the same Bearer authentication and return `{"accepted":true,"requestId":"<uuid>"}` when Brevo accepts the message.

### Deployment succeeded — `POST /v1/email/deployment-success`

Required: `to`, `projectName`, `environment`. Optional: `name`, `version`, `deploymentUrl` (must be an HTTPS URL on `APP_BASE_URL` or its subdomain).

```json
{
  "to": "ops@example.com",
  "name": "Alex",
  "projectName": "viora-api",
  "environment": "production",
  "version": "v1.8.2",
  "deploymentUrl": "https://cviora.online/deployments/dep_123"
}
```

### Deployment failed — `POST /v1/email/deployment-failure`

Required: `to`, `projectName`, `environment`, `errorMessage`. Optional: `name`, `version`, `deploymentUrl` (same URL restriction). Error details are truncated to 5,000 characters and HTML-escaped. Do not include secrets, access tokens, or sensitive environment values in `errorMessage`.

```json
{
  "to": "ops@example.com",
  "name": "Alex",
  "projectName": "viora-api",
  "environment": "production",
  "version": "v1.8.2",
  "errorMessage": "Health check failed after deployment (HTTP 503).",
  "deploymentUrl": "https://cviora.online/deployments/dep_123"
}
```

### Billing threshold — `POST /v1/email/billing-threshold`

Required: `to`, `thresholdPercent` (number from 1 to 1000), `currentSpend`, `budgetLimit`. Optional: `name`, `billingPeriod`, `billingUrl` (same URL restriction). `currentSpend` and `budgetLimit` are display strings, e.g. `₹8,500` and `₹10,000`, so the backend controls currency formatting.

```json
{
  "to": "finance@example.com",
  "name": "Alex",
  "thresholdPercent": 85,
  "currentSpend": "₹8,500",
  "budgetLimit": "₹10,000",
  "billingPeriod": "December 2026",
  "billingUrl": "https://cviora.online/settings/billing"
}
```

The main backend is responsible for deciding when thresholds are crossed, preventing duplicate alerts, and selecting recipients. The Worker only formats and sends the notification.
