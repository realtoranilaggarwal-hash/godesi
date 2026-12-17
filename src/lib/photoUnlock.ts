import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_PREFIX = "godesi_photo_unlock_";

function signingSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.DATABASE_URL ||
    "godesi-photo-unlock-fallback-secret"
  );
}

export function photoUnlockCookieName(eventId: string): string {
  const safeId = eventId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `${COOKIE_PREFIX}${safeId}`;
}

export function signPhotoUnlockToken(eventId: string): string {
  return createHmac("sha256", signingSecret())
    .update(`event-photo-unlock:${eventId}`)
    .digest("hex");
}

export function verifyPhotoUnlockToken(
  eventId: string,
  token: string | null | undefined,
): boolean {
  if (!token) return false;
  const expected = signPhotoUnlockToken(eventId);
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function hashPhotoUnlockIp(ip: string): string {
  return createHash("sha256")
    .update(`photo-unlock:${ip.trim().toLowerCase()}`)
    .digest("hex");
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
