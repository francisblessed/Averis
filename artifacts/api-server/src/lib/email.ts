import nodemailer from "nodemailer";

const FROM = process.env.FROM_EMAIL ?? "no-reply@kel.health";

function isEmailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; path?: string; content?: string | Buffer; contentType?: string }>;
}

export async function sendEmail(opts: EmailOptions): Promise<void> {
  if (!isEmailConfigured()) {
    console.log(`[Email — not configured] TO: ${opts.to} | SUBJECT: ${opts.subject}`);
    return;
  }
  const transport = getTransporter();
  await transport.sendMail({ from: FROM, ...opts });
}

const colors = { teal: "#1DB8A4", navy: "#0A1628" };

function wrap(content: string) {
  return `<!DOCTYPE html><html><body style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;margin:0;padding:32px 0;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="580" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;">
<tr><td style="background:${colors.navy};padding:24px 32px;"><span style="font-size:20px;font-weight:700;color:#fff;letter-spacing:-0.5px;font-style:italic;">averis</span></td></tr>
<tr><td style="padding:32px;">${content}</td></tr>
<tr><td style="padding:20px 32px;background:#F8FAFC;font-size:12px;color:#6B7280;">
This email was sent by Averis Health Platform · <a href="mailto:support@kel.health" style="color:${colors.teal};">support@kel.health</a>
</td></tr></table></td></tr></table></body></html>`;
}

function h2(text: string) {
  return `<h2 style="margin:0 0 8px;font-size:22px;font-weight:700;color:${colors.navy};">${text}</h2>`;
}
function p(text: string) {
  return `<p style="margin:12px 0;font-size:15px;line-height:1.6;color:#374151;">${text}</p>`;
}
function btn(text: string, url: string) {
  return `<a href="${url}" style="display:inline-block;margin:20px 0 8px;padding:12px 28px;background:${colors.teal};color:#fff;font-weight:600;font-size:15px;border-radius:8px;text-decoration:none;">${text}</a>`;
}
function table(rows: string[][]) {
  const rowsHtml = rows.map(([label, val]) => `<tr><td style="padding:8px 0;color:#6B7280;font-size:14px;">${label}</td><td style="padding:8px 0;font-size:14px;font-weight:600;text-align:right;">${val}</td></tr>`).join("");
  return `<table width="100%" style="border-collapse:collapse;margin:16px 0;">${rowsHtml}</table>`;
}

export function emailPaymentConfirmed(opts: { name: string; planName: string; amount: string; invoiceUrl?: string }) {
  return {
    subject: "Payment confirmed — your subscription is active",
    html: wrap(`${h2("Payment confirmed!")}
${p(`Hi ${opts.name}, your <strong>${opts.planName}</strong> subscription is now active.`)}
${table([["Amount paid", opts.amount], ["Plan", opts.planName]])}
${opts.invoiceUrl ? btn("View invoice", opts.invoiceUrl) : ""}
${p("Your profile is listed in the marketplace and your subscription benefits are active. Thank you for being part of Averis.")}`),
  };
}

export function emailPaymentFailed(opts: { name: string; updateUrl: string }) {
  return {
    subject: "Action required — your payment failed",
    html: wrap(`${h2("Your payment failed")}
${p(`Hi ${opts.name}, we were unable to process your latest subscription payment.`)}
${p("Your profile will remain active for a 7-day grace period. Please update your payment method to avoid an interruption in service.")}
${btn("Update payment method", opts.updateUrl)}
${p("If you have questions, contact Averis support at <a href='mailto:support@kel.health'>support@kel.health</a>.")}`),
  };
}

export function emailSubscriptionCanceled(opts: { name: string; reactivateUrl: string }) {
  return {
    subject: "Your subscription has been cancelled",
    html: wrap(`${h2("Subscription cancelled")}
${p(`Hi ${opts.name}, your Averis marketplace subscription has been cancelled.`)}
${p("Your provider profile will no longer appear in patient search results. You can reactivate at any time.")}
${btn("Reactivate my subscription", opts.reactivateUrl)}
${p("We'd love to have you back. Questions? Email <a href='mailto:support@kel.health'>support@kel.health</a>.")}`),
  };
}

export function emailSubscriptionUpdated(opts: { name: string; oldPlan: string; newPlan: string; newPrice: string; billingUrl: string }) {
  return {
    subject: "Your plan has been updated",
    html: wrap(`${h2("Plan updated")}
${p(`Hi ${opts.name}, your Averis plan has been changed.`)}
${table([["Previous plan", opts.oldPlan], ["New plan", opts.newPlan], ["New price", opts.newPrice]])}
${btn("Manage billing", opts.billingUrl)}
${p("Your new benefits are active immediately.")}`),
  };
}

export function emailPackageActivated(opts: { patientName: string; packageName: string; items: Array<{ label: string; amount: string }>; total: string; dashboardUrl: string }) {
  const rows = opts.items.map((i) => [i.label, i.amount]);
  rows.push(["Total", opts.total]);
  return {
    subject: "Your Wellness Package is now active",
    html: wrap(`${h2("Your Wellness Package is now active!")}
${p(`Hi ${opts.patientName}, payment was received for your <strong>${opts.packageName}</strong> package. All included providers have been notified.`)}
${table(rows)}
${btn("View your package", opts.dashboardUrl)}
${p("Your care team will be in touch shortly to schedule your sessions.")}`),
  };
}

export function emailPayoutSent(opts: { providerName: string; amount: string; expectedArrival: string; dashboardUrl: string }) {
  return {
    subject: "You have a payout on its way",
    html: wrap(`${h2("Payout on its way!")}
${p(`Hi ${opts.providerName}, you have a payout from Averis incoming.`)}
${table([["Amount", opts.amount], ["Expected arrival", opts.expectedArrival]])}
${btn("View your dashboard", opts.dashboardUrl)}
${p("Payouts typically arrive within 2–3 business days after the expected date.")}`),
  };
}
