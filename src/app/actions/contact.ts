"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { SITE } from "@/lib/site";
import { sendEmail, shell } from "@/lib/email";
import { type ActionState, fieldError } from "@/lib/actions";
import { CONTACT_TOPICS, SALES_TOPICS } from "@/lib/contact";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const MAX_TRACKED_IPS = 1000;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string) {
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

const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name"),
  email: z.string().trim().email("Enter an email we can reply to"),
  phone: z.string().trim().max(30).optional(),
  topic: z.enum(CONTACT_TOPICS),
  preferredTime: z.string().trim().max(120).optional(),
  message: z
    .string()
    .trim()
    .min(20, "Please describe your query (20+ characters)"),
});

const guestLeadSchema = z.object({
  title: z.string().trim().min(5, "Give your requirement a clear title").max(160),
  category: z.string().trim().min(2, "Pick a category").max(120),
  city: z.string().trim().min(2, "Enter your city, state, or Nationwide USA").max(100),
  description: z
    .string()
    .trim()
    .min(20, "Describe what you need (20+ characters)")
    .max(2000),
  preferredTime: z.string().trim().max(120).optional(),
  contactName: z.string().trim().min(2, "Tell us your name").max(80),
  contactEmail: z.string().trim().email("Enter an email we can reply to"),
  contactPhone: z.string().trim().max(30).optional(),
});

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function sendContactMessageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Hidden honeypot: automated scrapers get a benign response without triggering email.
  if (String(formData.get("website") ?? "").trim().length > 0) {
    return {
      success:
        "Thanks — your message is with our team. We reply within one business day.",
    };
  }

  const hdrs = headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return { error: "Too many messages — please wait a few minutes and try again." };
  }

  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the form",
    };
  }

  const { name, email, phone, topic, preferredTime, message } = parsed.data;
  const to = SALES_TOPICS.includes(topic) ? SITE.salesEmail : SITE.supportEmail;

  try {
    const sent = await sendEmail({
      to,
      subject: `[${topic}] message from ${name}`,
      html: shell(
        `New enquiry — ${escape(topic)}`,
        `<p><strong>${escape(name)}</strong> &lt;${escape(email)}&gt;${
          phone ? ` · ${escape(phone)}` : ""
        }${preferredTime ? `<br/>Preferred window: ${escape(preferredTime)}` : ""}</p>
         <p style="white-space:pre-wrap">${escape(message)}</p>`,
      ),
    });

    if (!sent) {
      return {
        error: "We could not send that right now. Please try again shortly.",
      };
    }

    return {
      success:
        "Thanks — your message is with our team. We reply within one business day (Mon–Sun 9:00 AM–8:00 PM ET).",
    };
  } catch (error) {
    return fieldError(error);
  }
}

export async function submitGuestLeadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (String(formData.get("website") ?? "").trim().length > 0) {
    return {
      success:
        "Thanks — we received your buyer request and will connect you with matching GoDesi businesses within one business day.",
    };
  }

  const hdrs = headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return { error: "Too many requests — please wait a few minutes and try again." };
  }

  const parsed = guestLeadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check the form",
    };
  }

  const {
    title,
    category,
    city,
    description,
    preferredTime,
    contactName,
    contactEmail,
    contactPhone,
  } = parsed.data;

  try {
    const sent = await sendEmail({
      to: SITE.supportEmail,
      subject: `[Guest Buyer Request · ${category}] ${title} (${city})`,
      html: shell(
        `Guest buyer request — ${escape(category)}`,
        `<p><strong>${escape(title)}</strong></p>
         <p><strong>Buyer:</strong> ${escape(contactName)} &lt;${escape(contactEmail)}&gt;${
           contactPhone ? ` · ${escape(contactPhone)}` : ""
         }<br/><strong>Location:</strong> ${escape(city)}${
           preferredTime ? `<br/><strong>Preferred window:</strong> ${escape(preferredTime)}` : ""
         }</p>
         <p style="white-space:pre-wrap">${escape(description)}</p>`,
      ),
    });

    if (!sent) {
      return {
        error: "We could not submit that right now. Please try again shortly.",
      };
    }

    return {
      success:
        "Received! Our GoDesi team will match your request with listed businesses and reply within one business day (Mon–Sun 9:00 AM–8:00 PM ET).",
    };
  } catch (error) {
    return fieldError(error);
  }
}
