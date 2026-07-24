import nodemailer from "nodemailer";

function transporter() {
  const values = [process.env.SMTP_HOST, process.env.SMTP_USER, process.env.SMTP_PASSWORD];
  if (values.some((value) => !value || value.startsWith("PASTE_"))) return null;
  return nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === "true", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } });
}

function shell(title: string, body: string) {
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const logoUrl = `${baseUrl}/cloptyx-icon.png`;
  const fontUrl = `${baseUrl}/fonts/pavelt.otf`;
  return `<!doctype html><html><head><style>@font-face{font-family:Pavelt;src:url('${escapeHtml(fontUrl)}') format('opentype');font-weight:400;font-style:normal}</style></head><body style="margin:0;background:#bdd8e9;font-family:Arial,sans-serif;color:#001d39"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:40px 16px"><table role="presentation" width="600" style="max-width:100%;background:#ffffff;border:1px solid #7bbde8;border-radius:12px;box-shadow:0 18px 48px rgba(0,29,57,.12)"><tr><td style="padding:36px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:13px"><img src="${escapeHtml(logoUrl)}" width="52" height="52" alt="Cloptyx" style="display:block;width:52px;height:52px"></td><td style="color:#0a4174;font-family:Pavelt,Arial,sans-serif;font-size:29px;font-weight:700;line-height:1">Cloptyx</td></tr></table><h1 style="font-size:27px;line-height:1.2;margin:30px 0 18px;color:#001d39">${title}</h1>${body}</td></tr></table></td></tr></table></body></html>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export async function sendEmail(to: string, subject: string, html: string) {
  const client = transporter();
  if (!client) {
    if (process.env.NODE_ENV !== "production") console.info(`[Cloptyx email preview] ${subject} -> ${to}`);
    return { delivered: false, preview: true };
  }
  await client.sendMail({ from: process.env.EMAIL_FROM ?? "Cloptyx <no-reply@cloptyx.com>", to, subject, html });
  return { delivered: true, preview: false };
}

function invitationExpiry(expiresAt: Date) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(expiresAt);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("day")} ${value("month")} ${value("year")} &bull; ${value("hour")}:${value("minute")} ${value("dayPeriod").toUpperCase()} IST`;
}

export function invitationEmail(invitationId: string, name: string, code: string, expiresAt: Date) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/invite?invitation=${encodeURIComponent(invitationId)}&code=${encodeURIComponent(code)}`;
  const firstName = name === "Invited user" ? "there" : escapeHtml(name.trim().split(/\s+/)[0] || "there");
  return shell("Welcome!", `<p style="font-size:16px;margin:0 0 14px">Hello ${firstName},</p><p style="font-size:15px;line-height:1.65;margin:0;color:#0a4174">You&apos;ve been invited to join your organisation&apos;s secure Cloptyx workspace.<br>Use the invitation below to activate your account.</p><p style="font-size:17px;font-weight:700;color:#0a4174;margin:28px 0 10px">Invitation code</p><div style="display:inline-block;min-width:250px;padding:18px 24px;border:1px solid #7bbde8;border-radius:10px;background:#bdd8e9;color:#001d39;font-size:36px;line-height:1;font-weight:700;letter-spacing:10px;text-align:center">${escapeHtml(code)}</div><p style="margin:20px 0 0;color:#49769f;font-size:14px">&#9200; Valid until ${invitationExpiry(expiresAt)}</p><div style="margin-top:22px;padding:14px 16px;border-radius:8px;background:#edf4f8;color:#49769f;font-size:13px;line-height:1.55">&#128274; This invitation is unique to you.<br>Never share your invitation link or activation code with anyone.</div><p style="margin-top:28px"><a href="${escapeHtml(url)}" style="display:inline-block;background:#0a4174;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:7px;font-weight:700">Join Workspace</a></p><div style="margin-top:34px;padding-top:20px;border-top:1px solid #bdd8e9;color:#49769f;font-size:13px;line-height:1.6">Need help?<br><a href="mailto:cloptyx@gmail.com" style="color:#0a4174;text-decoration:none;font-weight:700">cloptyx@gmail.com</a></div>`);
}

export function resetEmail(name: string, token: string) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/reset-password?token=${encodeURIComponent(token)}`;
  return shell("Reset your password", `<p>Hello ${name.split(" ")[0]},</p><p>A password reset was requested for your Cloptyx account. This link expires in one hour.</p><p style="margin-top:28px"><a href="${url}" style="display:inline-block;background:#0a4174;color:#fff;text-decoration:none;padding:13px 20px;border-radius:6px;font-weight:700">Reset password</a></p><p>If you did not request this, no action is required.</p>`);
}
