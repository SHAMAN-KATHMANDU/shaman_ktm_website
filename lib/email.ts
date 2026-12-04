// SMTP mailer for customer-facing email (password resets, order lifecycle).
// With no SMTP_HOST configured the transport degrades to console logging, so
// dev/local keeps working with zero setup — mirroring the admin reset flow's
// dev-echo behaviour.
//
// Like lib/audit.ts, sends are fire-and-forget: sendEmail never throws, so a
// mail outage can't fail a checkout or password-reset request. That is
// deliberate and is NOT changed here — a mail problem must never fail a
// checkout.
//
// What IS different: degrading to a console line is a convenience in
// development and a DEFECT in production. Unconfigured, a customer asking for
// a password reset is told to check their inbox, nothing errors, and the reset
// link goes to stdout. Same code path, opposite meaning — so the log level and
// the wording now depend on which one we are in. Loud, never fatal: throwing
// or refusing to boot would trade a swallowed email for a dead site, and
// production is running with SMTP unset right now.

import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

interface EmailArgs {
  to: string;
  subject: string;
  html: string;
}

export function maskEmail(address: string): string {
  return address
    .split(",")
    .map((part) => {
      const value = part.trim();
      const at = value.lastIndexOf("@");
      if (at < 0) return "***";
      const local = value.slice(0, at);
      const domain = value.slice(at + 1);
      return local ? `${local[0]}***@${domain}` : `***@${domain}`;
    })
    .join(", ");
}

/**
 * What became of a send.
 *
 * Returned rather than thrown, so a caller that wants to know CAN know while
 * the fire-and-forget contract is untouched — every existing caller does
 * `void sendEmail(...)` and is unaffected. Nothing acts on this yet; it exists
 * so that the next thing that needs to (a retry queue, a health check, telling
 * an admin their own reset link never went out) is not forced to re-derive it
 * from log strings.
 */
export type EmailResult = "sent" | "dropped_no_smtp" | "failed";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

/**
 * How to report a send attempted with no transport configured.
 *
 * Pure, and exported, so the decision is covered by the ordinary test suite
 * instead of being reachable only through a real send against a real
 * environment — which is exactly why it went unnoticed for months.
 */
export function unconfiguredSeverity(
  nodeEnv: string | undefined,
): "info" | "error" {
  return nodeEnv === "production" ? "error" : "info";
}

// The remediation is printed once per process. Repeating twelve lines of
// instructions on every dropped message would bury the drops themselves —
// and this codebase has just been bitten by a log flood that hid real events.
let explained = false;

function reportUnconfigured(args: EmailArgs): void {
  if (unconfiguredSeverity(env.NODE_ENV) === "info") {
    console.log("[email-dev] would send:", {
      to: args.to,
      subject: args.subject,
    });
    return;
  }
  console.error(
    "[email] MISCONFIGURED — SMTP_HOST is not set. This message was DROPPED, not queued and not retried; the recipient will never receive it and the caller was told nothing.",
    { to: maskEmail(args.to), subject: args.subject },
  );
  if (!explained) {
    explained = true;
    console.error(
      "[email] Every email this process sends will be dropped until SMTP is configured. The variables must be in the app service's environment: block of the compose file the host actually runs AND have values in its .env; adding them to .env alone does nothing. Re-create the container afterwards (docker compose up -d app) — an image update will not pick them up. See deploy/prod/check-env.sh.",
    );
  }
}

export async function sendEmail(args: EmailArgs): Promise<EmailResult> {
  try {
    const t = getTransporter();
    if (!t) {
      reportUnconfigured(args);
      return "dropped_no_smtp";
    }
    const from = env.SMTP_FROM_EMAIL || env.SMTP_USER;
    const info = await t.sendMail({
      from: `"${env.SMTP_FROM_NAME}" <${from}>`,
      to: args.to,
      subject: args.subject,
      html: args.html,
    });
    console.log("[email] sent", {
      to: maskEmail(args.to),
      subject: args.subject,
      messageId: info.messageId,
      response: info.response,
    });
    return "sent";
  } catch (err) {
    console.error("[email] send failed", {
      to: maskEmail(args.to),
      subject: args.subject,
      error: err instanceof Error ? err.message : String(err),
    });
    return "failed";
  }
}

// ─── Templates ───────────────────────────────────────────────────────────────
// Interpolated values are user-controlled (names, notes) — always escape.

function esc(v: string): string {
  return v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Email clients cannot read CSS variables, so the Gallery plaster tokens from
// app/globals.css are mirrored here (test/design/storefront-contrast.test.ts
// checks they stay equal). Fonts fall back to system faces: mail clients do
// not load web fonts.
export const EMAIL_COLORS = {
  ground: "#ECEBE6",
  surface: "#F8F7F3",
  ink: "#161714",
  mute: "#65665F",
  line: "#D0CFC7",
  accent: "#2F4A3E",
} as const;
const C = EMAIL_COLORS;
const BODY_FONT = "Mulish,Helvetica,Arial,sans-serif";
const DISPLAY_FONT = "Marcellus,Georgia,serif";

function shell(title: string, body: string): string {
  return `<div style="background:${C.ground};padding:24px 12px">
<div style="font-family:${BODY_FONT};max-width:560px;margin:0 auto;padding:32px 24px;background:${C.surface};border:1px solid ${C.line};color:${C.ink};font-size:16px;line-height:26px">
  <h1 style="font-family:${DISPLAY_FONT};color:${C.ink};font-size:26px;line-height:34px;font-weight:400;margin:0 0 16px">${esc(title)}</h1>
  ${body}
  <p style="margin-top:32px;color:${C.mute};font-size:13px;line-height:20px">Shaman Kathmandu</p>
</div>
</div>`;
}

export function passwordResetEmail(args: {
  name: string;
  resetUrl: string;
}): { subject: string; html: string } {
  return {
    subject: "Reset your Shaman Kathmandu password",
    html: shell(
      "Reset your password",
      `<p>Hi ${esc(args.name)},</p>
  <p>We received a request to reset your password. The link below is valid for 30 minutes:</p>
  <p style="margin:24px 0"><a href="${esc(args.resetUrl)}" style="color:${C.accent}">${esc(args.resetUrl)}</a></p>
  <p>If you didn't request this, you can safely ignore this email.</p>`,
    ),
  };
}

export function orderConfirmationEmail(args: {
  name: string;
  number: string;
  items: { productName: string; quantity: number; priceAtOrder: number }[];
  total: number;
  deliveryAddress: string;
  orderUrl: string;
}): { subject: string; html: string } {
  const rows = args.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${esc(i.productName)} × ${i.quantity}</td><td style="padding:6px 0;text-align:right">NPR ${(i.priceAtOrder * i.quantity).toLocaleString("en-US")}</td></tr>`,
    )
    .join("");
  return {
    subject: `Order ${args.number} confirmed — Shaman Kathmandu`,
    html: shell(
      `Order ${args.number} confirmed`,
      `<p>Hi ${esc(args.name)}, thank you for your order.</p>
  <table style="width:100%;border-collapse:collapse;margin:16px 0;color:${C.ink}">${rows}
    <tr><td style="padding:10px 0;border-top:1px solid ${C.line}"><strong>Total (cash on delivery)</strong></td><td style="padding:10px 0;border-top:1px solid ${C.line};text-align:right"><strong>NPR ${args.total.toLocaleString("en-US")}</strong></td></tr>
  </table>
  <p>Delivery to: ${esc(args.deliveryAddress)}</p>
  <p>We'll confirm your order shortly. Track it any time: <a href="${esc(args.orderUrl)}" style="color:${C.accent}">${esc(args.orderUrl)}</a></p>`,
    ),
  };
}

export function orderStatusEmail(args: {
  name: string;
  number: string;
  status: string;
  notes?: string | null;
  orderUrl: string;
}): { subject: string; html: string } {
  return {
    subject: `Order ${args.number} update: ${args.status} — Shaman Kathmandu`,
    html: shell(
      `Order ${args.number} is now ${esc(args.status)}`,
      `<p>Hi ${esc(args.name)},</p>
  <p>Your order <strong>${esc(args.number)}</strong> is now <strong>${esc(args.status)}</strong>.</p>
  ${args.notes ? `<p>${esc(args.notes)}</p>` : ""}
  <p>Track it any time: <a href="${esc(args.orderUrl)}" style="color:${C.accent}">${esc(args.orderUrl)}</a></p>`,
    ),
  };
}
