import { NextResponse } from "next/server";
import { z } from "zod";
import { CONTACT_TOPICS, SALES_TOPICS } from "@/lib/contact";
import { sendEmail, shell } from "@/lib/email";
import { siteUrl } from "@/lib/format";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const MAX_TRACKED_IPS = 1000;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  if (hits.size > MAX_TRACKED_IPS) {
    hits.forEach((timestamps, key) => {
      const alive = timestamps.filter((at) => now - at < WINDOW_MS);
      if (alive.length === 0) hits.delete(key);
      else hits.set(key, alive);
    });
    if (hits.size > MAX_TRACKED_IPS) {
      const oldestKey = hits.keys().next().value;
      if (oldestKey !== undefined) hits.delete(oldestKey);
    }
  }
  const recent = (hits.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      new URL(request.url).host
    )
      .split(",")[0]
      .trim()
      .toLowerCase();
    const siteHost = new URL(siteUrl()).host.toLowerCase();
    const bareSiteHost = siteHost.replace(/^www\./, "");
    return (
      originHost === requestHost ||
      originHost === siteHost ||
      originHost === bareSiteHost ||
      originHost === `www.${bareSiteHost}`
    );
  } catch {
    return false;
  }
}

const schema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  email: z.string().trim().email("Enter an email we can reply to"),
  phone: z.string().trim().max(30).optional(),
  topic: z.enum(CONTACT_TOPICS).default("Find a seller / buyer request"),
  city: z.string().trim().max(80).optional(),
  preferredTime: z.string().trim().max(100).optional(),
  message: z
    .string()
    .trim()
    .min(20, "Please describe your query (20+ characters)")
    .max(2000),
  website: z.string().optional(),
});

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin submissions are not allowed." },
      { status: 403 },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many enquiries — please try again shortly." },
      { status: 429 },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check the form" },
      { status: 400 },
    );
  }

  // Hidden honeypot: bots that fill `website` get a benign reply without email delivery.
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({
      ok: true,
      message: "Thanks — your message has been received.",
    });
  }

  const { name, email, phone, topic, city, preferredTime, message } = parsed.data;
  const to = SALES_TOPICS.includes(topic) ? SITE.salesEmail : SITE.supportEmail;

  const meta = [
    phone ? `Phone/WhatsApp: ${escapeHtml(phone)}` : "",
    city ? `Location: ${escapeHtml(city)}` : "",
    preferredTime ? `Preferred reply/call window: ${escapeHtml(preferredTime)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const sent = await sendEmail({
    to,
    subject: `[${topic}] enquiry from ${name}`,
    html: shell(
      `New enquiry — ${escapeHtml(topic)}`,
      `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt;${
        meta ? `<br/>${meta}` : ""
      }</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    ),
  });

  if (!sent) {
    console.error("CONTACT_API email delivery failed:", JSON.stringify({ name, email, topic, city }));
    return NextResponse.json(
      {
        ok: false,
        error:
          "We could not deliver your enquiry right now. Please try again shortly or email support@godesi.com.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    emailed: true,
    message:
      "Thanks — your request is with the GoDesi team. We reply within one business day (Mon–Sun 9:00 AM–8:00 PM ET).",
  });
}
