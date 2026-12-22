export interface Env {
  INTERNAL_API_KEY: string;
  BREVO_API_KEY: string;
  BRAND_NAME: string;
  APP_BASE_URL: string;
  MAIL_FROM: string;
  SUPPORT_EMAIL: string;
  EMAIL_LOGO_URL?: string;
}
export interface EmailPayload {
  to: string; name?: string; verificationUrl?: string; resetUrl?: string; loginUrl?: string; details?: string;
  oldEmail?: string; newEmail?: string; title?: string; message?: string; scheduledAt?: string;
  projectName?: string; environment?: string; version?: string; deploymentUrl?: string; errorMessage?: string;
  thresholdPercent?: number; currentSpend?: string; budgetLimit?: string; billingUrl?: string; billingPeriod?: string;
}
