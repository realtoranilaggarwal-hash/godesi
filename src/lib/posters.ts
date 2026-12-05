import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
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
};

/** An approved event, with its date and venue already written out for print. */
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
    },
  });
  if (!event || event.status !== "APPROVED") return null;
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
  const place = event.address?.trim() || [event.city, event.state].filter(Boolean).join(", ");
  return {
    slug: event.slug,
    title: event.title,
    dateLine: `${day} · ${time}`,
    venueLine: venue,
    placeLine: place,
  };
}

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
    const absolute = new URL(url, siteUrl()).toString();
    const response = await fetch(absolute, { next: { revalidate: 86400 } });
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

export function posterPngHeaders(headers: Headers, filename: string, download: boolean) {
  const out = new Headers(headers);
  out.set("Cache-Control", "public, max-age=3600");
  if (download) out.set("Content-Disposition", `attachment; filename="${filename}"`);
  return out;
}
