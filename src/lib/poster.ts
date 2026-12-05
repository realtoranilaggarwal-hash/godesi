import QRCode from "qrcode";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { effectivePlan } from "@/lib/plans";
import { LEGACY_EVENT_ZONE } from "@/lib/time";

/** 70 × 100 cm, written in hundredths of an inch so one layout serves print and PNG. */
export const POSTER_W = 2756;
export const POSTER_H = 3937;
/** PNG export: 4134 × 5906 px, about 150 DPI at full size. */
export const POSTER_PNG_SCALE = 1.5;
export const POSTER_PNG_W = 4134;
export const POSTER_PNG_H = 5906;

/** A length in poster units (1/100 in): inches for HTML, pixels for the PNG. */
export type Unit = (n: number) => number | string;
export const inches: Unit = (n) => `${n / 100}in`;
export const pngPx: Unit = (n) => n * POSTER_PNG_SCALE;

export const BRAND_GRADIENT = "linear-gradient(90deg, #f97316 0%, #e11d48 50%, #4f46e5 100%)";
export const BRAND_GRADIENT_TALL = "linear-gradient(160deg, #f97316 0%, #e11d48 45%, #4f46e5 100%)";

/** "godesi.com" for printing, without the scheme. */
export function printedHost() {
  return siteUrl().replace(/^https?:\/\//, "").replace(/^www\./, "");
}

/** A vector QR as an SVG data URL, high error correction so a logo can sit in the middle. */
export async function qrSvg(target: string, dark = "#1e1b4b") {
  const svg = await QRCode.toString(target, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "H",
    color: { dark, light: "#ffffff" },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/**
 * An image as a data URL for the PNG renderer, which can only draw PNG, JPEG
 * and SVG; anything else (or a failed fetch) comes back null and is left out.
 */
export async function imageDataUrl(src: string | null | undefined) {
  if (!src) return null;
  try {
    let url = new URL(src, siteUrl());
    const own = url.origin === new URL(siteUrl()).origin;
    let response: Response | null = null;
    // Off-site redirects are followed by hand so every hop is re-checked.
    for (let hop = 0; hop < 4; hop++) {
      if (!own && !isPublicHttpsUrl(url)) return null;
      response = await fetch(url, {
        next: { revalidate: 86400 },
        redirect: own ? "follow" : "manual",
      });
      const location = response.headers.get("location");
      if (own || response.status < 300 || response.status >= 400 || !location) break;
      url = new URL(location, url);
      response = null;
    }
    if (!response?.ok) return null;
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(type)) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Off-site images only over https to a public host name, never to localhost, private or literal IPs. */
function isPublicHttpsUrl(url: URL) {
  if (url.protocol !== "https:" || url.port) return false;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host.startsWith("[") || /^[\d.]+$/.test(host)) return false;
  return !/(^|\.)(localhost|local|internal|localdomain)$/.test(host);
}

/** Inter in three weights from /public/fonts, for the PNG renderer. */
export async function posterFonts() {
  const weights = [500, 700, 900] as const;
  const fonts = await Promise.all(
    weights.map(async (weight) => {
      try {
        const response = await fetch(`${siteUrl()}/fonts/inter-${weight}.woff`, {
          next: { revalidate: 86400 * 30 },
        });
        if (!response.ok) return null;
        return { name: "Inter", data: await response.arrayBuffer(), weight, style: "normal" as const };
      } catch {
        return null;
      }
    }),
  );
  return fonts.filter((font): font is NonNullable<typeof font> => font !== null);
}

const posterBusinessSelect = {
  slug: true,
  name: true,
  category: true,
  city: true,
  state: true,
  logoUrl: true,
  googleReviewUrl: true,
  owner: { select: { plan: true, planExpiresAt: true } },
} as const;

/** Wall posters are a paid-member perk: approved cards whose owner's plan is active. */
export async function memberPosterBusiness(slug: string) {
  const business = await db.business.findFirst({
    where: { status: "APPROVED", OR: [{ slug }, { previousSlugs: { has: slug } }] },
    select: posterBusinessSelect,
  });
  if (!business?.owner || effectivePlan(business.owner) === "FREE") return null;
  return business;
}

export type PosterBusiness = NonNullable<Awaited<ReturnType<typeof memberPosterBusiness>>>;

/** Every approved card with a paid owner, for the admin print list. */
export async function paidMemberPosterBusinesses() {
  const rows = await db.business.findMany({
    where: { status: "APPROVED", owner: { plan: { not: "FREE" } } },
    select: posterBusinessSelect,
    orderBy: { name: "asc" },
  });
  return rows.filter((row) => row.owner && effectivePlan(row.owner) !== "FREE");
}

export function memberPosterUrls(business: Pick<PosterBusiness, "slug">) {
  return {
    visit: `${siteUrl()}/business/${business.slug}?src=qr`,
    printed: `${printedHost()}/business/${business.slug}`,
  };
}

export async function posterEvent(slug: string) {
  return db.event.findFirst({
    where: { slug, status: "APPROVED" },
    select: {
      slug: true,
      title: true,
      startsAt: true,
      endsAt: true,
      timeZone: true,
      venue: true,
      address: true,
      city: true,
      state: true,
      sourceId: true,
      pushedFrom: true,
      seatsTotal: true,
      tiers: { select: { kind: true } },
    },
  });
}

export type PosterEvent = NonNullable<Awaited<ReturnType<typeof posterEvent>>>;

/** Date, time and headline lines for an event poster, in the event's own zone. */
export function eventPosterLines(event: PosterEvent) {
  const timeZone = event.timeZone || LEGACY_EVENT_ZONE;
  const startsAt = new Date(event.startsAt);
  const endsAt = event.endsAt ? new Date(event.endsAt) : null;
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone,
  }).format(startsAt);
  const time = (value: Date) =>
    new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(value);
  const shortDate = (value: Date) =>
    new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone }).format(value);
  const span = endsAt ? endsAt.getTime() - startsAt.getTime() : 0;
  const times =
    span >= 24 * 3600_000
      ? `${time(startsAt)} – ${shortDate(endsAt!)}, ${time(endsAt!)}`
      : span >= 60_000
        ? `${time(startsAt)} – ${time(endsAt!)}`
        : time(startsAt);
  const parts = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone })
    .formatToParts(startsAt)
    .reduce<Record<string, string>>((acc, part) => ({ ...acc, [part.type]: part.value }), {});
  const month = Number(parts.month);
  const day = Number(parts.day);
  const newYear = (month === 12 && day >= 30) || (month === 1 && day === 1);
  // Same split as the event page: imported listings take free RSVPs, pushed-only
  // ones sell on the organiser's site, everything else sells on GoDesi.
  const imported = event.sourceId !== null;
  const pushedOnly =
    !imported &&
    Boolean(event.pushedFrom) &&
    event.seatsTotal === 0 &&
    !event.tiers.some((tier) => tier.kind !== "SPONSOR");
  return {
    headline: newYear ? "New Year Party" : "You're Invited",
    cta: imported
      ? "Scan to RSVP free on Godesi.com"
      : pushedOnly
        ? "Scan for tickets & details on Godesi.com"
        : "Scan to buy tickets on Godesi.com",
    date,
    times,
    place:
      event.address && event.address.toLowerCase().includes(event.city.toLowerCase())
        ? event.address
        : [event.address, [event.city, event.state].filter(Boolean).join(", ")]
            .filter(Boolean)
            .join(" · "),
  };
}

export function eventPosterUrls(event: Pick<PosterEvent, "slug">) {
  return {
    tickets: `${siteUrl()}/events/${event.slug}`,
    printed: `${printedHost()}/events/${event.slug}`,
  };
}

/** A CSS length list ("padding: a b c") from poster units, for either renderer. */
export function lengths(u: Unit, ...values: number[]) {
  return values
    .map((value) => {
      const length = u(value);
      return typeof length === "number" ? `${length}px` : length;
    })
    .join(" ");
}

/** width/height attributes for <img>, which the PNG renderer needs as numbers. */
export function imgSize(u: Unit, width: number, height = width) {
  const w = u(width);
  const h = u(height);
  return typeof w === "number" && typeof h === "number" ? { width: w, height: h } : {};
}

/** The site's Inter for HTML (inherited from <body>), the loaded "Inter" for the PNG. */
export function posterFont(u: Unit) {
  return typeof u(1) === "number" ? "Inter" : "inherit";
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Stamps a PNG with a pHYs chunk so print software places it at 70 × 100 cm (150 DPI). */
export function withPrintDpi(png: ArrayBuffer, dpi = POSTER_PNG_W / (POSTER_W / 100)) {
  const source = new Uint8Array(png);
  const ihdrEnd = 8 + 8 + 13 + 4;
  const pixelsPerMetre = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  view.setUint32(8, pixelsPerMetre);
  view.setUint32(12, pixelsPerMetre);
  chunk[16] = 1;
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const out = new Uint8Array(source.length + chunk.length);
  out.set(source.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(source.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return out;
}
