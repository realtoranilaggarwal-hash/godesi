import type { Prisma, EliteBadge, EliteStatus } from "@prisma/client";

export const ELITE_STATUS_LABELS: Record<EliteStatus, string> = {
  PENDING: "Waiting for review",
  APPROVED: "Approved — our team will contact you",
  INTERVIEW_PENDING: "Interview being scheduled",
  INTERVIEW_COMPLETED: "Interview done — profile being prepared",
  PUBLISHED: "Published in GoDesi Elite",
  REJECTED: "Not accepted this time",
};

export const ELITE_BADGES: Record<
  EliteBadge,
  {
    label: string;
    ribbon: string;
    card: string;
    /** Ring around the portrait, and how large it is: paid tiers show a bigger face. */
    photo: string;
    photoSize: string;
  }
> = {
  FEATURED: {
    label: "⭐ Elite",
    ribbon: "bg-gradient-to-r from-amber-500 to-rose-500 text-white",
    card: "border-[3px] border-amber-400 bg-gradient-to-br from-amber-50 via-white to-white shadow-[0_0_0_1px_rgba(180,131,10,0.25),0_8px_20px_-8px_rgba(180,131,10,0.45)]",
    photo: "ring-2 ring-amber-400 ring-offset-2",
    photoSize: "h-20 w-20",
  },
  PREMIUM: {
    label: "💎 Premium",
    ribbon: "bg-gradient-to-r from-indigo-500 to-sky-500 text-white",
    card: "border-2 border-amber-300 bg-gradient-to-br from-amber-50/70 via-white to-white shadow-sm",
    photo: "ring-2 ring-amber-300 ring-offset-2",
    photoSize: "h-16 w-16",
  },
  BASIC: {
    label: "Member",
    ribbon: "bg-amber-100 text-amber-900",
    card: "border border-amber-200 bg-amber-50/20",
    photo: "ring-1 ring-amber-200 ring-offset-1",
    photoSize: "h-12 w-12",
  },
};

/** Interview formats an applicant can offer; "Skip interview" is allowed. */
export const INTERVIEW_TYPES = [
  "Phone interview",
  "WhatsApp interview",
  "Facebook Live",
  "Zoom interview",
  "Skip interview",
];

export const ELITE_CATEGORIES = [
  "Business & Entrepreneurship",
  "Real Estate",
  "Finance & Insurance",
  "Healthcare",
  "Technology",
  "Law & Immigration",
  "Education",
  "Arts, Media & Music",
  "Singers & Musicians",
  "Keynote Speakers & Lecturers",
  "Spiritual & Motivational Speakers",
  "Anchors, Hosts & Entertainers",
  "Coaches, Trainers & Mentors",
  "Authors & Thought Leaders",
  "Food & Hospitality",
  "Community & Non-profit",
  "Religion & Culture",
  "Sports & Fitness",
  "Public Service & Politics",
  "Other",
];

/** Services an Elite professional / artist / speaker can be booked for. */
export const ELITE_BOOKING_SERVICES = [
  "Singing / Live Performance",
  "Keynote Speaking",
  "Guest Lecture / Workshop",
  "Event Hosting / Emcee",
  "Panel / Podcast Guest",
  "Private Coaching / Consultation",
] as const;

export type EliteBookingInfo = {
  services: string[];
  fee: string;
  note: string;
};

/** Reads optional speaking/singing/lecture booking info stored inside storySheet JSON. */
export function readEliteBooking(storySheet: unknown): EliteBookingInfo | null {
  if (!storySheet || typeof storySheet !== "object" || Array.isArray(storySheet)) {
    return null;
  }
  const raw = (storySheet as Record<string, unknown>).booking;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const services = Array.isArray(obj.services)
    ? obj.services
        .map(String)
        .filter((s) => (ELITE_BOOKING_SERVICES as readonly string[]).includes(s))
    : [];
  const fee = typeof obj.fee === "string" ? obj.fee.trim().slice(0, 200) : "";
  const note = typeof obj.note === "string" ? obj.note.trim().slice(0, 300) : "";
  if (!services.length && !fee && !note) return null;
  return { services, fee, note };
}

/** Merges booking info into an existing storySheet JSON object without clobbering interview answers. */
export function withEliteBooking(
  existing: unknown,
  booking: EliteBookingInfo | null,
): Prisma.InputJsonValue | undefined {
  const base =
    existing && typeof existing === "object" && !Array.isArray(existing)
      ? { ...(existing as Record<string, unknown>) }
      : {};
  if (!booking || (!booking.services.length && !booking.fee && !booking.note)) {
    if (!Object.keys(base).length) return undefined;
    delete base.booking;
    return base as Prisma.InputJsonValue;
  }
  return {
    ...base,
    booking: {
      services: booking.services,
      fee: booking.fee,
      note: booking.note,
    },
  } as Prisma.InputJsonValue;
}

/** Resolves a GoDesi /business/[slug] path from either the linked user's business or entry URLs. */
export function resolveEliteBusinessLink(entry: {
  businessName?: string | null;
  profileUrl?: string | null;
  websiteUrl?: string | null;
  user?: {
    business?: { slug: string; name: string; status: string } | null;
  } | null;
}): { href: string; label: string } | null {
  const approvedBiz =
    entry.user?.business?.status === "APPROVED" ? entry.user.business : null;
  if (approvedBiz) {
    return { href: `/business/${approvedBiz.slug}`, label: approvedBiz.name };
  }
  for (const url of [entry.profileUrl, entry.websiteUrl]) {
    if (!url) continue;
    if (/^https?:\/\/(www\.)?godesi\.com\/business\/[^/?#]+/i.test(url)) {
      try {
        return {
          href: new URL(url).pathname,
          label: entry.businessName || "Business Profile",
        };
      } catch {
        // ignore malformed URL
      }
    }
  }
  return null;
}

export const ELITE_LEVELS: {
  badge: EliteBadge;
  title: string;
  tagline: string;
  howToReach: string;
}[] = [
  {
    badge: "BASIC",
    title: "Elite Member",
    tagline: "Published GoDesi Elite recognition profile & directory listing.",
    howToReach: "Apply or get nominated (free to apply).",
  },
  {
    badge: "PREMIUM",
    title: "💎 Premium Elite",
    tagline: "Larger portrait, direct WhatsApp & website links, and priority placement.",
    howToReach: "Upgrade with an Elite interview or placement boost package.",
  },
  {
    badge: "FEATURED",
    title: "⭐ Featured Elite",
    tagline: "Top-of-directory spotlight, gold star badge across personal & business profiles, and embedded interview video.",
    howToReach: "Upgrade anytime via Stripe ($250 launch offer or placement boost).",
  },
];

/** Speaking and performing talents an Elite member can list on their profile. */
export const ELITE_TALENTS = [
  "Keynote speaking",
  "Singing",
  "Stand-up comedy",
  "Motivational talk",
  "Emcee",
  "Poetry",
  "Dance",
];
export type ElitePackageId =
  | "INTERVIEW"
  | "INTERVIEW_1Y"
  | "VIDEO_PRO"
  | "BOOST_100"
  | "BOOST_250"
  | "BOOST_500";

/**
 * Elite is paid-for recognition: the interview fee covers the shoot and a short
 * edit, the film is produced from material the member supplies, and a boost
 * simply lifts the profile higher inside its section.
 */
export const ELITE_PACKAGES: Record<
  ElitePackageId,
  {
    label: string;
    usd: number;
    /** Set while an offer runs: the price the package normally sells at. */
    listUsd?: number;
    blurb: string;
    kind: "INTERVIEW" | "VIDEO" | "BOOST";
    /** Years the Elite profile and its top slot are held for. */
    years?: number;
  }
> = {
  INTERVIEW: {
    label: "Elite interview + profile for 5 years — launch offer",
    usd: 250,
    listUsd: 500,
    years: 5,
    blurb:
      "One-time. Our team interviews you by phone, WhatsApp, Zoom or Facebook Live, publishes your Elite profile with a 30–60 second video, and holds your top slot for five years — five years for less than the price of one while the launch offer runs.",
    kind: "INTERVIEW",
  },
  INTERVIEW_1Y: {
    label: "Elite interview + profile for 1 year",
    usd: 500,
    years: 1,
    blurb:
      "The same interview and published profile, held for one year. Renew at the price of the day.",
    kind: "INTERVIEW",
  },
  VIDEO_PRO: {
    label: "3-minute professional film",
    usd: 500,
    blurb:
      "A professionally produced three-minute film built from the photos, footage and story you provide, embedded at the top of your profile.",
    kind: "VIDEO",
  },
  BOOST_100: {
    label: "Placement boost — $100",
    usd: 100,
    blurb: "Moves your profile above others in your section.",
    kind: "BOOST",
  },
  BOOST_250: {
    label: "Placement boost — $250",
    usd: 250,
    blurb: "Higher placement than the $100 boost.",
    kind: "BOOST",
  },
  BOOST_500: {
    label: "Placement boost — $500",
    usd: 500,
    blurb: "Top of your section, ahead of smaller boosts.",
    kind: "BOOST",
  },
};

export function elitePackageOrNull(value: string) {
  const id = value as ElitePackageId;
  const item = ELITE_PACKAGES[id];
  return item ? { id, ...item } : null;
}

/**
 * Spend inside a live term first, then newest — so paying members sit on top
 * while their term runs and drop back to date order once it lapses.
 */
export const ELITE_ORDER: Prisma.EliteEntryOrderByWithRelationInput[] = [
  { rankCents: "desc" },
  { publishedAt: "desc" },
];

export type EliteFilters = {
  category?: string;
  city?: string;
  country?: string;
  badge?: string;
  available?: string;
  q?: string;
};

/** Only published entries are ever public. */
export function eliteWhere(filters: EliteFilters): Prisma.EliteEntryWhereInput {
  const where: Prisma.EliteEntryWhereInput = { status: "PUBLISHED" };
  if (filters.category) where.category = filters.category;
  if (filters.city) where.city = { equals: filters.city, mode: "insensitive" };
  if (filters.country) where.country = { equals: filters.country, mode: "insensitive" };
  if (filters.badge === "FEATURED" || filters.badge === "PREMIUM") {
    where.badge = filters.badge;
  }
  if (filters.available === "1" || filters.available === "true") {
    where.availableForEvents = true;
  }
  if (filters.q) {
    where.OR = [
      { fullName: { contains: filters.q, mode: "insensitive" } },
      { businessName: { contains: filters.q, mode: "insensitive" } },
      { shortBio: { contains: filters.q, mode: "insensitive" } },
      { achievements: { contains: filters.q, mode: "insensitive" } },
      { talentNote: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  return where;
}

/** Contact details are only shown for Premium and Featured entries. */
export function showsContact(badge: EliteBadge) {
  return badge !== "BASIC";
}
