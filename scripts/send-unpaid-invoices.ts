import { sendEmail } from "@/lib/email";
import { findInvoice, invoicePaid, usdMinor } from "@/lib/invoices";

/**
 * Sends a clean payment reminder to active unpaid direct invoice clients,
 * checking Stripe first so nobody who already paid receives an email.
 *
 *   STRIPE_SECRET_KEY=... RESEND_API_KEY=... EMAIL_FROM=... npx tsx scripts/send-unpaid-invoices.ts [--send]
 */
const SITE = "https://godesi.com";

const TARGET_KEYS = [
  "dsl-limo-service-1yr-9a4e7c2b1f6d",
  "suhag-jewelers-nye-2000-7c4e9a1b2f8d",
  "ahuja-brands-premium-8f4d2c91e6b3",
  "bangle-house-5yr-dbc3bd8d8603",
  "preet-jewelers-5yr-8d41c7e2b9a6",
  "master-lakshman-0b09bc7020fc",
  "renu-grm-ee183b7a6e65",
];

async function main() {
  const send = process.argv.includes("--send");
  let sent = 0;
  let skipped = 0;

  for (const key of TARGET_KEYS) {
    const inv = findInvoice(key);
    if (!inv || !inv.email) {
      console.log(`MISSING: ${key}`);
      continue;
    }
    const paid = await invoicePaid(key);
    if (paid) {
      console.log(`SKIP (PAID): ${inv.client} <${inv.email}> (${key})`);
      skipped++;
      continue;
    }
    const payUrl = `${SITE}/pay/${inv.key}`;
    const amount = usdMinor(inv.amountMinor);
    const subject = `GoDesi Invoice Reminder: ${inv.client} — ${amount}${inv.renewsYearly ? "/year" : ""}`;
    const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#1f2937;line-height:1.55">
<p>Hello ${inv.client},</p>
<p>Here is a quick reminder with your direct payment link for your <b>GoDesi.com</b> package:</p>
<div style="border:2px solid #4f46e5;border-radius:12px;padding:16px 20px;margin:16px 0;background:#eef2ff">
<p style="margin:0;font-size:18px"><b>${inv.title}</b></p>
<p style="margin:8px 0 0;font-size:14px;color:#334155">${inv.description}</p>
<p style="margin:14px 0 0"><a href="${payUrl}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px">Pay ${amount}${inv.renewsYearly ? "/year" : ""} Invoice →</a></p>
<p style="margin:10px 0 0;font-size:13px;color:#64748b">Secure card payment via Stripe. You will receive a receipt by email immediately.</p>
</div>
<p>If you already paid via Zelle, check, or cash — or have any questions — just reply to this email or call/WhatsApp <b>(732) 983-7958</b>.</p>
<p>Thank you,<br><b>Anil Aggarwal</b><br>GoDesi.com · (732) 983-7958</p>
</div>`;

    if (!send) {
      console.log(`DRY-RUN: ${inv.client} <${inv.email}> — ${amount} — ${payUrl}`);
      continue;
    }

    const ok = await sendEmail({
      to: inv.email,
      subject,
      html,
      replyTo: "godesibiz@gmail.com",
    });
    console.log(`${ok ? "SENT" : "FAILED"}: ${inv.client} <${inv.email}> — ${amount}`);
    if (ok) sent++;
  }

  console.log({ mode: send ? "sent" : "dry-run", sent, skipped });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
