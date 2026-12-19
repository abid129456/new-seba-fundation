import { env } from "../env";

export function isResetEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL?.trim());
}

export async function sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
  if (!isResetEmailConfigured()) throw new Error("Password reset email is not configured.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: "Reset your Seba Foundation password",
      html: `<p>We received a request to reset the password for your Seba Foundation account.</p><p><a href="${resetUrl}">Choose a new password</a></p><p>This link expires in one hour. If you did not request this change, you can ignore this email.</p>`,
    }),
  });
  if (!response.ok) throw new Error(`Password reset email delivery failed (HTTP ${response.status}).`);
}

export async function sendSebaEmail(to: string, subject: string, html: string): Promise<void> {
  if (!isResetEmailConfigured()) return;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: [to], subject, html }),
  });
  if (!response.ok) throw new Error(`Resend delivery failed (HTTP ${response.status}).`);
}
