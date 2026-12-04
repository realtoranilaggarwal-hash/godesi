/** New Year's Eve 2026 midnight, New York time. */
export const NYE_MIDNIGHT = "2027-01-01T00:00:00-05:00";

/** The party's image banner holds the top strip through Dec 30, then the strip goes back to rotation. */
export const NYE_STRIP_ENDS = "2026-12-31T00:00:00-05:00";

export const NYE_STRIP_IMAGE = "/banners/nye-2027-top-strip.webp";

export function nyeStripLive(now = Date.now()) {
  return new Date(NYE_STRIP_ENDS).getTime() > now;
}
