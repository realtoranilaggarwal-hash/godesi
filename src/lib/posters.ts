import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { EVENT_CATEGORIES } from "@/lib/eventCategories";
import { publicUrl } from "@/lib/pageRead";
import { effectivePlan } from "@/lib/plans";
import { LEGACY_EVENT_ZONE } from "@/lib/time";

/** Wall poster sizes in inches: 70 × 100 cm portrait and 50 × 50 cm square. */
export const POSTER_SIZES = {
  large: { width: 27.56, height: 39.37, label: "70 × 100 cm (27.56 × 39.37 in)" },
  square: { width: 19.69, height: 19.69, label: "50 × 50 cm (19.69 × 19.69 in)" },
} as const;

export type PosterSize = keyof typeof POSTER_SIZES;

/** PNG exports render at 150 DPI: large 4134 × 5906 px, square 2954 × 2954 px. */
export const POSTER_PNG_DPI = 150;

/** CSS pixels per inch, so the HTML poster measures true inches on screen and in print. */
export const CSS_PX_PER_INCH = 96;

export function posterSize(value: string | null | undefined): PosterSize {
  return value === "square" ? "square" : "large";
}

export function posterPixels(size: PosterSize, dpi = POSTER_PNG_DPI) {
  const { width, height } = POSTER_SIZES[size];
  return { width: Math.round(width * dpi), height: Math.round(height * dpi) };
}

/** Short "why join" points for the poster, adapted from /why-godesi. */
export const WHY_JOIN = [
  "Your own godesi.com page with QR code and WhatsApp button",
  "Found in the desi directory by trade and town",
  "Buyer requests: reply to people who need you today",
  "Events, tickets, news and live desi radio",
] as const;

export const WHY_JOIN_LINE =
  "Join free at godesi.com — your own page, QR code and WhatsApp button, found by the desi community.";

/** The site host without the scheme, for printing under a QR. */
export function printedHost() {
  return siteUrl().replace(/^https?:\/\//, "");
}

export type MemberPosterBusiness = {
  slug: string;
  name: string;
  category: string;
  city: string;
  state: string | null;
  logoUrl: string | null;
  googleReviewUrl: string | null;
};

/** An approved business whose owner is on an active paid plan; null otherwise. */
export async function memberPosterBusiness(slug: string): Promise<MemberPosterBusiness | null> {
  const business = await db.business.findFirst({
    where: { status: "APPROVED", OR: [{ slug }, { previousSlugs: { has: slug } }] },
    select: {
      slug: true,
      name: true,
      category: true,
      city: true,
      state: true,
      logoUrl: true,
      googleReviewUrl: true,
      owner: { select: { plan: true, planExpiresAt: true } },
    },
  });
  if (!business?.owner || effectivePlan(business.owner) === "FREE") return null;
  return {
    slug: business.slug,
    name: business.name,
    category: business.category,
    city: business.city,
    state: business.state,
    logoUrl: business.logoUrl,
    googleReviewUrl: business.googleReviewUrl?.trim() || null,
  };
}

export function memberPosterTargets(business: MemberPosterBusiness) {
  return {
    visit: `${siteUrl()}/business/${business.slug}?src=qr`,
    review: business.googleReviewUrl,
  };
}

export function welcomeLine(business: Pick<MemberPosterBusiness, "name" | "category" | "city">) {
  const category = business.category.trim().toLowerCase();
  return `Welcome to ${business.name} — your ${category || "local business"} in ${business.city}`;
}

export type PosterEvent = {
  slug: string;
  title: string;
  dateLine: string;
  venueLine: string;
  placeLine: string;
  /** Tickets are only sold on the organizer's own site, not on GoDesi. */
  sellsElsewhere: boolean;
};

const NEW_YEAR = EVENT_CATEGORIES.find((option) => option.slug === "new-year-party");

export function isNewYearEvent(event: {
  title: string;
  categorySlug: string | null;
  categorySlugs: string[];
  genres: string[];
}) {
  return (
    event.categorySlug === "new-year-party" ||
    event.categorySlugs.includes("new-year-party") ||
    event.genres.includes("new-year-party") ||
    Boolean(NEW_YEAR?.match.test(event.title))
  );
}

function placeLine(address: string | null, city: string | null, state: string | null) {
  const street = address?.trim() ?? "";
  const locality = [city, state].filter(Boolean).join(", ");
  if (!street) return locality;
  if (!locality) return street;
  const parts = street.split(",").map((part) => part.trim().toLowerCase());
  const town = city?.trim().toLowerCase();
  // Already a full address — "street, town, state…", or ending in a state code or ZIP/PIN —
  // possibly in a different town from the listing's city; "123 Main St, Suite 200" is not.
  const complete =
    (town && parts.slice(1).some((part) => part === town || part.startsWith(`${town} `))) ||
    parts.length >= 3 ||
    (parts.length === 2 && /(^|\s)[A-Z]{2}(\s+\d{5}(-\d{4})?)?$|\b\d{5,6}$/.test(street.split(",")[1].trim()));
  return complete ? street : `${street}, ${locality}`;
}

/** An approved New Year event, with its date and venue already written out for print. */
export async function posterEvent(slug: string): Promise<PosterEvent | null> {
  const event = await db.event.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      status: true,
      startsAt: true,
      timeZone: true,
      venue: true,
      hallName: true,
      address: true,
      city: true,
      state: true,
      categorySlug: true,
      categorySlugs: true,
      genres: true,
      pushedFrom: true,
      sourceId: true,
      seatsTotal: true,
      tiers: { where: { kind: { not: "SPONSOR" } }, select: { id: true }, take: 1 },
    },
  });
  if (!event || event.status !== "APPROVED" || !isNewYearEvent(event)) return null;
  const timeZone = event.timeZone || LEGACY_EVENT_ZONE;
  const day = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone,
  }).format(event.startsAt);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(event.startsAt);
  const venue = [event.venue, event.hallName].filter(Boolean).join(" · ");
  return {
    slug: event.slug,
    title: event.title,
    dateLine: `${day} · ${time}`,
    venueLine: venue,
    placeLine: placeLine(event.address, event.city, event.state),
    sellsElsewhere: event.sourceId === null && Boolean(event.pushedFrom) && event.seatsTotal === 0 && !event.tiers.length,
  };
}

export const NEW_YEAR_EVENT_WHERE = {
  OR: [
    { categorySlug: "new-year-party" },
    { categorySlugs: { has: "new-year-party" } },
    { genres: { has: "new-year-party" } },
    { title: { contains: "new year", mode: "insensitive" as const } },
    { title: { contains: "nye", mode: "insensitive" as const } },
    { title: { contains: "31st night", mode: "insensitive" as const } },
  ],
};

export function eventPosterTarget(slug: string) {
  return `${siteUrl()}/events/${slug}`;
}

/** A QR as an SVG data URL: sharp at any print size. High correction leaves room for the logo. */
export async function qrSvgDataUrl(target: string, dark = "#1e1b4b") {
  const svg = await QRCode.toString(target, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark, light: "#ffffff" },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** A file from /public as a data URL — read from disk, falling back to the live site. */
export async function publicImageDataUrl(publicPath: string) {
  const type = publicPath.endsWith(".svg") ? "image/svg+xml" : publicPath.endsWith(".png") ? "image/png" : "image/jpeg";
  try {
    const data = await readFile(path.join(process.cwd(), "public", publicPath));
    return `data:${type};base64,${data.toString("base64")}`;
  } catch {
    return remoteImageDataUrl(`${siteUrl()}/${publicPath.replace(/^\//, "")}`);
  }
}

/** A remote image as a data URL for next/og, or null when it can't be drawn there (e.g. WebP). */
export async function remoteImageDataUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    let target = await publicUrl(new URL(url, siteUrl()).toString());
    let response = await fetch(target.toString(), { redirect: "manual", next: { revalidate: 86400 } });
    for (let hop = 0; hop < 3 && response.status >= 300 && response.status < 400; hop += 1) {
      const next = response.headers.get("location");
      if (!next) return null;
      target = await publicUrl(new URL(next, target).toString());
      response = await fetch(target.toString(), { redirect: "manual", next: { revalidate: 86400 } });
    }
    if (!response.ok) return null;
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!["image/png", "image/jpeg", "image/jpg", "image/gif", "image/svg+xml"].includes(type)) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 600 | 800; style: "normal" };

let fontsPromise: Promise<OgFont[]> | null = null;

/** Inter in the weights the posters use; empty (next/og's default font) if Google Fonts is unreachable. */
export function posterFonts() {
  fontsPromise ??= (async () => {
    try {
      const css = await (
        await fetch("https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800", {
          next: { revalidate: 604800 },
        })
      ).text();
      const fonts: OgFont[] = [];
      const pattern = /font-weight:\s*(\d+);[^}]*?src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/g;
      for (let match = pattern.exec(css); match; match = pattern.exec(css)) {
        const weight = Number(match[1]) as OgFont["weight"];
        const response = await fetch(match[2], { next: { revalidate: 604800 } });
        if (response.ok) fonts.push({ name: "Inter", data: await response.arrayBuffer(), weight, style: "normal" });
      }
      return fonts;
    } catch {
      return [];
    }
  })();
  return fontsPromise.then((fonts) => {
    if (!fonts.length) fontsPromise = null;
    return fonts;
  });
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Stamps the PNG with its print resolution (pHYs chunk), so print software sizes it at 70 × 100 / 50 × 50 cm. */
export async function withPrintDpi(png: ArrayBuffer, dpi = POSTER_PNG_DPI) {
  const bytes = Buffer.from(png);
  const ihdrEnd = 8 + 4 + 4 + 13 + 4;
  if (bytes.length < ihdrEnd || bytes.toString("latin1", 12, 16) !== "IHDR") return bytes;
  const perMetre = Math.round(dpi / 0.0254);
  const body = Buffer.alloc(13);
  body.write("pHYs", 0, "latin1");
  body.writeUInt32BE(perMetre, 4);
  body.writeUInt32BE(perMetre, 8);
  body.writeUInt8(1, 12);
  const chunk = Buffer.alloc(21);
  chunk.writeUInt32BE(9, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), 17);
  return Buffer.concat([bytes.subarray(0, ihdrEnd), chunk, bytes.subarray(ihdrEnd)]);
}

export function posterPngHeaders(headers: Headers, filename: string, download: boolean) {
  const out = new Headers(headers);
  out.set("Cache-Control", "public, max-age=3600");
  if (download) out.set("Content-Disposition", `attachment; filename="${filename}"`);
  return out;
}
