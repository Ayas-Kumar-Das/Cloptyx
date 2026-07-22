import nodemailer from "nodemailer";

function transporter() {
  const values = [process.env.SMTP_HOST, process.env.SMTP_USER, process.env.SMTP_PASSWORD];
  if (values.some((value) => !value || value.startsWith("PASTE_"))) return null;
  return nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT ?? 587), secure: process.env.SMTP_SECURE === "true", auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } });
}

function shell(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f8fb;font-family:Arial,sans-serif;color:#11243a"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:40px 16px"><table role="presentation" width="560" style="max-width:100%;background:#fff;border:1px solid #dce8f1;border-radius:8px"><tr><td style="padding:32px"><div style="color:#087eea;font-size:22px;font-weight:700">Cloptyx</div><h1 style="font-size:24px;margin:28px 0 16px">${title}</h1>${body}<p style="margin-top:32px;color:#64748b;font-size:12px">Cloptyx Microsoft 365 control plane</p></td></tr></table></td></tr></table></body></html>`;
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

export function invitationEmail(name: string, code: string, expiresAt: Date) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/invite`;
  const firstName = escapeHtml(name.split(" ")[0] || "there");
  return shell("Welcome to Cloptyx", `<p>Hello ${firstName},</p><p>You have been invited to join Cloptyx.</p><p style="font-size:13px;color:#64748b;margin-top:24px">Invitation code</p><p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:6px 0">${escapeHtml(code)}</p><p>This invitation expires ${escapeHtml(expiresAt.toUTCString())}.</p><p style="margin-top:28px"><a href="${escapeHtml(url)}" style="display:inline-block;background:#087eea;color:#fff;text-decoration:none;padding:13px 20px;border-radius:6px;font-weight:700">Accept invitation</a></p>`);
}

export function resetEmail(name: string, token: string) {
  const url = `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/reset-password?token=${encodeURIComponent(token)}`;
  return shell("Reset your password", `<p>Hello ${name.split(" ")[0]},</p><p>A password reset was requested for your Cloptyx account. This link expires in one hour.</p><p style="margin-top:28px"><a href="${url}" style="display:inline-block;background:#087eea;color:#fff;text-decoration:none;padding:13px 20px;border-radius:6px;font-weight:700">Reset password</a></p><p>If you did not request this, no action is required.</p>`);
}
