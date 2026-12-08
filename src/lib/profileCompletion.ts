import { cache } from "react";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { currentUserId } from "@/lib/auth";
import { specialtySet } from "@/lib/specialties";

/** "2–3 lines about what you offer" — the bar CardCompleteness asks for too. */
export const DESCRIPTION_MIN = 160;

export type CompletionItem = {
  key: string;
  label: string;
  href: string;
  done: boolean;
};

export type ProfileCompletion = {
  /** Which profile counts: the business card, or the personal profile. */
  kind: "business" | "personal";
  percent: number;
  items: CompletionItem[];
  missing: CompletionItem[];
};

export type PersonalFields = {
  username: string | null;
  avatarUrl: string | null;
  bio: string | null;
  headline: string | null;
  location: string | null;
  skills: string[];
};

export type CardFields = {
  categorySlug: string | null;
  subcategorySlug: string | null;
  city: string;
  description: string | null;
  whatsappNumber: string | null;
  phone: string | null;
  availability: string | null;
  logoUrl: string | null;
  albumUrl: string | null;
  mediaCount: number;
};

const filled = (value: string | null | undefined) => Boolean(value?.trim());

export function personalItems(user: PersonalFields): CompletionItem[] {
  const href = "/dashboard/me";
  return [
    { key: "username", label: "your handle (godesi.com/you)", href, done: filled(user.username) },
    { key: "avatar", label: "a profile photo", href, done: filled(user.avatarUrl) },
    {
      key: "about",
      label: "a headline or short bio",
      href,
      done: filled(user.headline) || filled(user.bio),
    },
    { key: "location", label: "your city", href, done: filled(user.location) },
    { key: "skills", label: "your skills", href, done: user.skills.length > 0 },
  ];
}

export function cardItems(card: CardFields | null): CompletionItem[] {
  const href = "/dashboard/profile";
  if (!card) {
    return [{ key: "card", label: "your free business card", href, done: false }];
  }
  const items: CompletionItem[] = [
    { key: "category", label: "your category", href, done: filled(card.categorySlug) },
    { key: "city", label: "your city", href, done: filled(card.city) },
    {
      key: "description",
      label: "2–3 lines about what you offer",
      href,
      done: (card.description?.trim().length ?? 0) >= DESCRIPTION_MIN,
    },
    {
      key: "contact",
      label: "WhatsApp or phone",
      href,
      done: filled(card.whatsappNumber) || filled(card.phone),
    },
  ];
  // Only trades whose form asks for working hours can fill them in.
  if (specialtySet(card.subcategorySlug)?.availability)
    items.push({ key: "hours", label: "your hours", href, done: filled(card.availability) });
  items.push({
    key: "photos",
    label: "your logo or photos",
    // The logo is on the card form; the gallery may already be full of videos.
    href,
    done: filled(card.logoUrl) || filled(card.albumUrl) || card.mediaCount > 0,
  });
  return items;
}

/**
 * Members with a business card (or who said they are adding one) are measured
 * on the card; everyone else — clients, professionals, explorers — on the
 * personal profile.
 */
export function completionKind(
  user: { role: Role; joinGoals: string[] },
  hasCard: boolean,
): ProfileCompletion["kind"] {
  if (hasCard) return "business";
  return user.role === "BUSINESS" && user.joinGoals.includes("business-profile")
    ? "business"
    : "personal";
}

export function summarize(
  kind: ProfileCompletion["kind"],
  items: CompletionItem[],
): ProfileCompletion {
  const done = items.filter((item) => item.done).length;
  return {
    kind,
    percent: items.length ? Math.round((done / items.length) * 100) : 100,
    items,
    missing: items.filter((item) => !item.done),
  };
}

const CARD_SELECT = {
  categorySlug: true,
  subcategorySlug: true,
  city: true,
  description: true,
  whatsappNumber: true,
  phone: true,
  availability: true,
  logoUrl: true,
  albumUrl: true,
  _count: { select: { media: { where: { type: "IMAGE" } } } },
} as const;

/** One member's profile completion, or null when the account is gone. */
export async function profileCompletion(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      joinGoals: true,
      bannedAt: true,
      username: true,
      avatarUrl: true,
      bio: true,
      headline: true,
      location: true,
      skills: true,
      business: { select: CARD_SELECT },
    },
  });
  if (!user) return null;
  const card = user.business
    ? { ...user.business, mediaCount: user.business._count.media }
    : null;
  const kind = completionKind(user, Boolean(card));
  const completion = summarize(
    kind,
    kind === "business" ? cardItems(card) : personalItems(user),
  );
  return { role: user.role, banned: Boolean(user.bannedAt), completion };
}

/**
 * True while the signed-in member is still finishing their profile: they get
 * a clean, ad-free site until then. Visitors, staff and finished profiles see
 * the ads; a database hiccup errs on showing them.
 */
export const adFreeViewer = cache(async (): Promise<boolean> => {
  const id = await currentUserId();
  if (!id) return false;
  try {
    const row = await profileCompletion(id);
    if (!row || row.banned) return false;
    if (row.role === "ADMIN" || row.role === "MODERATOR") return false;
    return row.completion.percent < 100;
  } catch {
    return false;
  }
});
