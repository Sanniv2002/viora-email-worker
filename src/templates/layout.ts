import { escapeHtml } from "../security";

const c = { bg: "#f5f2fc", surface: "#ffffff", alt: "#faf8ff", border: "#ddd6f0", heading: "#241a45", text: "#2a2147", muted: "#6b6390", link: "#6d28d9", purple: "#7c3aed", lavender: "#c4b5fd" };
const font = "'Segoe UI',-apple-system,'Helvetica Neue',Arial,sans-serif";

export function emailLayout(opts: { preheader: string; title: string; body: string; buttonLabel?: string; buttonUrl?: string; footerNote?: string }, brand = "Viora", logoUrl = "") {
  const safeLogo = logoUrl && /^https:\/\//i.test(logoUrl) ? escapeHtml(logoUrl) : "";
  const mark = safeLogo
    ? `<img src="${safeLogo}" width="36" height="36" alt="Viora logo" style="display:block;width:36px;height:36px;border:0;border-radius:9px">`
    : `<table role="presentation" width="36" height="36" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="${c.lavender}" style="width:36px;height:36px;border-radius:9px;color:#2e1065;font-family:${font};font-size:20px;font-weight:800">V</td></tr></table>`;
  const button = opts.buttonLabel && opts.buttonUrl ? `<tr><td align="left" style="padding:26px 0 8px"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td align="center" bgcolor="${c.purple}" style="border-radius:8px;background-color:${c.purple}"><a href="${escapeHtml(opts.buttonUrl)}" style="display:inline-block;padding:14px 22px;border:1px solid ${c.purple};border-radius:8px;color:#fff;text-decoration:none;font-family:${font};font-size:14px;line-height:18px;font-weight:700">${escapeHtml(opts.buttonLabel)}</a></td></tr></table></td></tr>` : "";
  const year = new Date().getUTCFullYear();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${c.bg};color:${c.text};font-family:${font};font-size:15px;line-height:1.65">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all">${escapeHtml(opts.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${c.bg}" style="width:100%;background:${c.bg};padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;border:1px solid ${c.border};border-radius:12px;background:${c.surface}">
<tr><td style="padding:24px 32px 20px;border-bottom:1px solid ${c.border}"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td valign="middle">${mark}</td><td valign="middle" style="padding-left:11px;color:${c.heading};font-family:${font};font-size:21px;line-height:1;font-weight:800;letter-spacing:-.5px">${escapeHtml(brand)}</td></tr></table><div style="padding-top:9px;color:${c.muted};font-family:${font};font-size:10px;line-height:1.4;font-weight:700;letter-spacing:1.1px;text-transform:uppercase">Build · Deploy · Operate</div></td></tr>
<tr><td style="padding:34px 32px;background:${c.surface}"><div style="width:42px;height:4px;margin:0 0 22px;border-radius:4px;background:${c.purple}"></div><h1 style="margin:0 0 18px;color:${c.heading};font-family:${font};font-size:27px;line-height:1.2;font-weight:800;letter-spacing:-.7px">${escapeHtml(opts.title)}</h1><div style="color:${c.text};font-family:${font};font-size:15px;line-height:1.75">${opts.body}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${button}</table><div style="margin-top:24px;padding:13px 15px;border:1px solid ${c.border};border-radius:8px;background:${c.alt};color:${c.muted};font-family:${font};font-size:12px;line-height:1.65">${escapeHtml(opts.footerNote || "If you didn't request this, you can safely ignore this email.")}</div></td></tr>
<tr><td style="padding:21px 32px;background:${c.alt};border-top:1px solid ${c.border};color:${c.muted};font-family:${font};font-size:12px;line-height:1.8">Questions? Contact <a href="mailto:support@cviora.online" style="color:${c.link};font-weight:700;text-decoration:none">support@cviora.online</a><br>© ${year} ${escapeHtml(brand)}. All rights reserved.</td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px"><tr><td align="center" style="padding:16px 8px 0;color:${c.muted};font-family:${font};font-size:11px">A clearer way to build and operate your apps.</td></tr></table></td></tr></table></body></html>`;
}

export function actionText(title: string, paragraphs: string[], label?: string, url?: string) {
  return [title, "", ...paragraphs, ...(label && url ? ["", `${label}: ${url}`] : []), "", "Viora · Build · Deploy · Operate"].join("\n");
}
