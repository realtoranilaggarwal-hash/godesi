"use server";

import { revalidatePath } from "next/cache";
import { effectiveTierPrice, tierOnSale } from "@/lib/ticketTiers";
import { pingIndexNowInBackground } from "@/lib/indexNow";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { promoCookieName, resolveAmbassadorPromo } from "@/lib/ambassadorPromo";
import { z } from "zod";
import { db } from "@/lib/db";
import { isSinglesOnly, singlesBlocker } from "@/lib/singles";
import { readSpeakers } from "@/lib/eventSpeakers";
import { can, requireUser } from "@/lib/auth";
import { type ActionState, fieldError } from "@/lib/actions";
import { requestCurrency } from "@/lib/currency";
import {
  confirmTicket,
  pooledSeatsLeft,
  hidesSeatsLeft,
  releaseAssignedBalconyReservations,
  tierSeatsLeft,
  seatsLeft,
  ticketCode,
  uniqueEventSlug,
} from "@/lib/events";
import { instantFrom, isEventZone, LEGACY_EVENT_ZONE, zoneForPlace } from "@/lib/time";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { formatMinor, siteUrl, toMinor } from "@/lib/format";
import { getOrStartCouponIpLock, markCouponIpLockClaimed } from "@/lib/couponDecay";

const NO_DECAY_COUPONS = new Set(["CHIC10", "SAMAJ", "TIT"]);
import { escapeHtml, sendEmail } from "@/lib/email";
import { isSupportedVideoUrl } from "@/lib/video";
import { isAlbumLink } from "@/lib/photoAlbum";
import {
  checkCoupon,
  couponTierLimits,
  couponEligibleMinor,
  isPerSeatFixedCoupon,
  perSeatFixedLineDiscounts,
  MAX_COMP_TICKETS,
  maxTicketsPerBooking,
  normalizeCouponCode,
  describeCoupon,
} from "@/lib/coupons";
import {
  EVENT_FEATURES,
  ONLINE_OPEN_SEATS,
  PARTNER_COMMITMENTS,
} from "@/lib/eventOptions";
import {
  cleanEventCategories,
  cleanEventLanguages,
  eventTypeFromGenres,
  guessEventCategories,
} from "@/lib/eventCategories";
import { rememberVenue } from "@/lib/venues";
import { sentenceCase, titleCase } from "@/lib/titlecase";
import { payoutAccount, platformFeeMinor } from "@/lib/connect";
import { CARD_FEE_LABEL, cardFeeMinor } from "@/lib/cardFee";
import {
  MAX_OPEN_OFFLINE_CLAIMS,
  isOfflineMethod,
  offlinePayTo,
  sendOfflineClaimEmails,
} from "@/lib/offlinePay";
import { clubIsPremium } from "@/lib/clubs";
import { BRING_OPTIONS, PARTICIPATE_OPTIONS } from "@/lib/clubs";
import { isClubOrganizer } from "@/lib/clubAccess";
import { isFoodChoice } from "@/lib/academy";
import { parseAssignedBalconySeat } from "@/lib/balconySeats";

/** Seat types per event, e.g. Early bird / Couple / Online / VIP. */
const MAX_TIERS = 8;

type TierInput = { name: string; price: number; seatsTotal: number };

/**
 * Reads the repeated tier rows off the event form. Rows without a name are
 * ignored, so organisers can leave the tier block empty for a flat-priced event.
 */
function readTiers(formData: FormData): TierInput[] | { error: string } {
  const names = formData
    .getAll("tierName")
    .map((value) => String(value).trim());
  const prices = formData
    .getAll("tierPrice")
    .map((value) => String(value).trim());
  const seats = formData
    .getAll("tierSeats")
    .map((value) => String(value).trim());

  const tiers: TierInput[] = [];
  for (
    let index = 0;
    index < names.length && tiers.length < MAX_TIERS;
    index += 1
  ) {
    const name = names[index];
    if (!name) continue;

    const price = Number(prices[index] ?? 0);
    const seatsTotal = Number(seats[index] ?? 0);
    if (!Number.isFinite(price) || price < 0) {
      return { error: `Enter a valid price for the "${name}" ticket.` };
    }
    if (!Number.isInteger(seatsTotal) || seatsTotal < 1) {
      return { error: `Enter how many "${name}" seats are available.` };
    }
    tiers.push({ name, price: Math.round(price), seatsTotal });
  }
  return tiers;
}

const optionalUrl = z
  .string()
  .trim()
  .url("Enter a valid URL")
  .optional()
  .or(z.literal("").transform(() => undefined));

/** Same as optionalUrl but also accepts site-relative paths (/events/x.jpg). */
const optionalImageUrl = z
  .string()
  .trim()
  .refine(
    (value) => !value || value.startsWith("/") || /^https?:\/\//i.test(value),
    "Enter a valid image URL",
  )
  .optional()
  .or(z.literal("").transform(() => undefined));

type SessionInput = {
  title: string;
  stage: string | null;
  speaker: string | null;
  startTime: string | null;
  endTime: string | null;
};

const MAX_SESSIONS = 20;

/** Repeated agenda rows; rows without a title are skipped. */
function readSessions(formData: FormData): SessionInput[] {
  const titles = formData
    .getAll("sessionTitle")
    .map((value) => String(value).trim());
  const stages = formData
    .getAll("sessionStage")
    .map((value) => String(value).trim());
  const speakers = formData
    .getAll("sessionSpeaker")
    .map((value) => String(value).trim());
  const starts = formData
    .getAll("sessionStart")
    .map((value) => String(value).trim());
  const ends = formData
    .getAll("sessionEnd")
    .map((value) => String(value).trim());

  const sessions: SessionInput[] = [];
  for (
    let index = 0;
    index < titles.length && sessions.length < MAX_SESSIONS;
    index += 1
  ) {
    if (!titles[index]) continue;
    sessions.push({
      title: titles[index].slice(0, 160),
      stage: stages[index] || null,
      speaker: speakers[index] || null,
      startTime: starts[index] || null,
      endTime: ends[index] || null,
    });
  }
  return sessions;
}

const eventSchema = z.object({
  title: z.string().trim().min(5, "Give your event a clear title"),
  description: z.string().trim().min(20, "Describe the event (20+ characters)"),
  date: z.string().trim().min(1, "Event date is required"),
  time: z.string().trim().min(1, "Event time is required"),
  endDate: z.string().trim().optional(),
  endTime: z.string().trim().optional(),
  venue: z.string().trim().min(3, "Venue is required"),
  hallName: z.string().trim().max(120).optional(),
  hallCapacity: z.coerce
    .number()
    .int()
    .min(0, "Capacity cannot be negative")
    .optional(),
  venueUrl: optionalUrl,
  address: z.string().trim().max(300).optional(),
  mapsUrl: optionalUrl,
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required").optional(),
  country: z.string().trim().min(2, "Country is required").optional(),
  eventType: z.string().trim().max(60).optional(),
  mode: z.enum(["OFFLINE", "ONLINE", "HYBRID"]).default("OFFLINE"),
  frequency: z.enum(["ONE_TIME", "RECURRING"]).default("ONE_TIME"),
  recurrence: z.string().trim().max(120).optional(),
  onlineUrl: optionalUrl,
  websiteUrl: optionalUrl,
  tags: z.string().trim().max(300).optional(),
  categorySlug: z.string().trim().optional(),
  subcategorySlug: z.string().trim().optional(),
  price: z.coerce.number().int().min(0, "Price cannot be negative"),
  currency: z.enum(["INR", "USD"]).optional(),
  seatsTotal: z.coerce.number().int().min(1, "At least 1 seat is required"),
  imageUrl: optionalImageUrl,
  videoUrl: optionalUrl.refine(
    (value) => !value || isSupportedVideoUrl(value),
    "Paste a YouTube or Vimeo video link",
  ),
  liveUrl: optionalUrl.refine(
    (value) => !value || isSupportedVideoUrl(value),
    "Paste the YouTube Live link (youtube.com/live/… or youtu.be/…)",
  ),
  albumUrl: optionalUrl.refine(
    (value) => !value || isAlbumLink(value),
    "Paste a Google Photos album link (photos.app.goo.gl/…)",
  ),
});

/**
 * Turns the optional coupon box on the event form into a live TICKETS code. A
 * clashing or malformed code is skipped rather than losing the whole event.
 */
async function createLaunchCoupon(
  eventId: string,
  userId: string,
  formData: FormData,
) {
  const code = normalizeCouponCode(String(formData.get("couponCode") ?? ""));
  const percent = Number(formData.get("couponPercent") ?? 0);
  if (!code || !/^[A-Z0-9-]{3,24}$/.test(code)) return;
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) return;

  const clash = await db.coupon.findUnique({ where: { code } });
  if (clash) return;

  const maxRedemptions = Number(formData.get("couponMaxRedemptions") ?? 0);
  await db.coupon.create({
    data: {
      code,
      scope: "TICKETS",
      discountKind: "PERCENT",
      amount: percent,
      eventId,
      createdById: userId,
      maxRedemptions: maxRedemptions > 0 ? maxRedemptions : null,
    },
  });
}

export async function createEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let slug: string;
  try {
    const user = await requireUser();
    const onlineOnly = formData.get("mode") === "ONLINE";
    const parsed = eventSchema.safeParse({
      title: formData.get("title"),
      description: formData.get("description"),
      date: formData.get("date"),
      time: formData.get("time"),
      endDate: formData.get("endDate") ?? undefined,
      endTime: formData.get("endTime") ?? undefined,
      venue: formData.get("venue"),
      hallName: formData.get("hallName") ?? undefined,
      hallCapacity: formData.get("hallCapacity") || undefined,
      venueUrl: formData.get("venueUrl") ?? undefined,
      address: formData.get("address") ?? undefined,
      mapsUrl: formData.get("mapsUrl") ?? undefined,
      city: formData.get("city") || (onlineOnly ? "Online" : ""),
      state: formData.get("state") || (onlineOnly ? undefined : ""),
      country: formData.get("country") || (onlineOnly ? undefined : ""),
      eventType: formData.get("eventType") ?? undefined,
      mode: formData.get("mode") || "OFFLINE",
      frequency: formData.get("frequency") || "ONE_TIME",
      recurrence: formData.get("recurrence") ?? undefined,
      onlineUrl: formData.get("onlineUrl") ?? undefined,
      websiteUrl: formData.get("websiteUrl") ?? undefined,
      tags: formData.get("tags") ?? undefined,
      categorySlug: formData.get("categorySlug") ?? undefined,
      subcategorySlug: formData.get("subcategorySlug") ?? undefined,
      price: formData.get("price") || 0,
      currency: formData.get("currency") || undefined,
      seatsTotal:
        formData.get("seatsTotal") || (onlineOnly ? ONLINE_OPEN_SEATS : 1),
      imageUrl: formData.get("imageUrl") ?? undefined,
      videoUrl: formData.get("videoUrl") ?? undefined,
      liveUrl: formData.get("liveUrl") ?? undefined,
      albumUrl: formData.get("albumUrl") ?? undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    // An organiser types the time of the town the event is in; the zone box
    // says which, and defaults to the one their state suggests.
    const chosen = String(formData.get("timeZone") ?? "");
    const zone = isEventZone(chosen)
      ? chosen
      : zoneForPlace(parsed.data.state, parsed.data.country);

    const startsAt = instantFrom(parsed.data.date, parsed.data.time, zone);
    if (!startsAt) return { error: "Enter a valid date and time." };

    // An end time alone finishes the same day; an end date alone keeps the start time.
    const endsAt =
      parsed.data.endTime || parsed.data.endDate
        ? instantFrom(
            parsed.data.endDate || parsed.data.date,
            parsed.data.endTime || parsed.data.time,
            zone,
          )
        : null;
    if ((parsed.data.endTime || parsed.data.endDate) && !endsAt)
      return { error: "Enter a valid end date and time." };
    if (endsAt && endsAt <= startsAt)
      return { error: "The event has to end after it starts." };

    const tiers = readTiers(formData);
    if ("error" in tiers) return { error: tiers.error };

    // Free online-only events take no money, so there are no payout terms.
    const takesMoney =
      !onlineOnly ||
      parsed.data.price > 0 ||
      tiers.some((tier) => tier.price > 0);
    if (takesMoney && formData.get("acceptPayoutTerms") !== "on") {
      return {
        error: "Please confirm you understand how ticket money and fees work.",
      };
    }

    if (parsed.data.mode !== "OFFLINE" && !parsed.data.onlineUrl) {
      return { error: "Add the join link for an online or hybrid event." };
    }

    const speakers = await readSpeakers(formData);
    const sessions = readSessions(formData);
    const features = formData
      .getAll("features")
      .map((value) => String(value))
      .filter((value) => EVENT_FEATURES.includes(value));

    /** The deal only counts when every branding commitment is ticked. */
    const wantsPartnership = formData.get("partnerRequested") === "yes";
    const commitmentsMade = PARTNER_COMMITMENTS.every(
      (item) => formData.get(item.name) === "on",
    );
    if (wantsPartnership && !commitmentsMade) {
      return {
        error:
          "Tick all four branding commitments to join the Godesi promotion partnership, or choose “No thanks”.",
      };
    }
    const primaryCategory =
      parsed.data.subcategorySlug || parsed.data.categorySlug || null;
    const extraCategories = formData
      .getAll("extraCategorySlugs")
      .map((value) => String(value).trim())
      .filter(Boolean);
    const categorySlugs = Array.from(
      new Set(
        [primaryCategory, ...extraCategories].filter(Boolean) as string[],
      ),
    );
    // Untouched by the organiser, the title still puts the event in a list.
    const picked = cleanEventCategories(
      formData.getAll("genres").map((value) => String(value)),
    );
    const genres = picked.length
      ? picked
      : guessEventCategories(
          parsed.data.title,
          parsed.data.eventType,
          parsed.data.description,
        );
    const languages = cleanEventLanguages(
      formData.getAll("languages").map((value) => String(value)),
    );
    // The kind ticks double as the broad type, so the form asks it only once.
    const eventType =
      parsed.data.eventType || eventTypeFromGenres(genres) || "Other";
    const tags = (parsed.data.tags ?? "")
      .split(",")
      .map((tag) => tag.trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 10);

    const business = await db.business.findUnique({
      where: { ownerId: user.id },
    });
    slug = await uniqueEventSlug(parsed.data.title, parsed.data.city);

    const clubId = String(formData.get("clubId") ?? "").trim() || null;
    if (clubId && !(await isClubOrganizer(clubId, user))) {
      return { error: "Only a club's organisers can post events under it." };
    }
    const contributionRaw = String(formData.get("contributionMode") ?? "NONE");
    const contributionMode =
      contributionRaw === "SUGGESTED" || contributionRaw === "CUSTOM"
        ? contributionRaw
        : "NONE";
    const contributionAmount = Number(formData.get("contributionAmount") ?? 0);
    const contributionMinor =
      contributionMode === "SUGGESTED" &&
      Number.isFinite(contributionAmount) &&
      contributionAmount > 0
        ? toMinor(contributionAmount)
        : null;
    const contributionNote =
      contributionMode === "NONE"
        ? null
        : String(formData.get("contributionNote") ?? "")
            .trim()
            .slice(0, 200) || null;
    const bringOptions = formData
      .getAll("bringOptions")
      .map(String)
      .filter((v): v is (typeof BRING_OPTIONS)[number] =>
        (BRING_OPTIONS as readonly string[]).includes(v),
      );
    const participateOptions = formData
      .getAll("participateOptions")
      .map(String)
      .filter((v): v is (typeof PARTICIPATE_OPTIONS)[number] =>
        (PARTICIPATE_OPTIONS as readonly string[]).includes(v),
      );

    const venueRef =
      parsed.data.mode === "ONLINE"
        ? null
        : await rememberVenue({
            name: parsed.data.venue,
            city: parsed.data.city,
            state: parsed.data.state,
            country: parsed.data.country,
            address: parsed.data.address ?? null,
            mapsUrl: parsed.data.mapsUrl ?? null,
            website: parsed.data.venueUrl ?? null,
            hall: parsed.data.hallName ?? null,
          });

    /** With tiers the event totals mirror the tiers, so seat counts stay in step. */
    const seatsTotal = tiers.length
      ? tiers.reduce((sum, tier) => sum + tier.seatsTotal, 0)
      : parsed.data.seatsTotal;
    const price = tiers.length
      ? Math.min(...tiers.map((tier) => tier.price))
      : parsed.data.price;

    const created = await db.event.create({
      data: {
        slug,
        title: titleCase(parsed.data.title),
        description: sentenceCase(parsed.data.description),
        startsAt,
        endsAt,
        timeZone: zone,
        venue: venueRef?.name ?? titleCase(parsed.data.venue),
        hallName: venueRef ? parsed.data.hallName || null : null,
        hallCapacity: venueRef ? (parsed.data.hallCapacity ?? null) : null,
        venueUrl: venueRef ? (parsed.data.venueUrl ?? null) : null,
        address: venueRef ? parsed.data.address || null : null,
        mapsUrl: venueRef ? (parsed.data.mapsUrl ?? null) : null,
        venueRefId: venueRef?.id ?? null,
        features,
        partnerStatus: wantsPartnership ? "REQUESTED" : "NONE",
        partnerAgreedAt: wantsPartnership ? new Date() : null,
        city: titleCase(parsed.data.city),
        state: parsed.data.state ?? null,
        country: parsed.data.country ?? null,
        eventType,
        genres,
        languages,
        mode: parsed.data.mode,
        onlineUrl: parsed.data.onlineUrl ?? null,
        websiteUrl: parsed.data.websiteUrl ?? null,
        bonusNote:
          String(formData.get("bonusNote") ?? "")
            .trim()
            .slice(0, 200) || null,
        payoutTermsAt: takesMoney ? new Date() : null,
        frequency: parsed.data.frequency,
        recurrence:
          parsed.data.frequency === "RECURRING"
            ? parsed.data.recurrence || null
            : null,
        tags,
        imageUrl: parsed.data.imageUrl ?? null,
        videoUrl: parsed.data.videoUrl ?? null,
        liveUrl: parsed.data.liveUrl ?? null,
        liveTicketOnly:
          Boolean(parsed.data.liveUrl) &&
          formData.get("liveTicketOnly") === "on",
        askReferredBy: formData.get("askReferredBy") === "on",
        albumUrl: parsed.data.albumUrl ?? null,
        price,
        currency: parsed.data.currency ?? requestCurrency(),
        seatsTotal,
        organizerId: user.id,
        businessId: business?.id ?? null,
        clubId,
        contributionMode,
        contributionMinor,
        contributionNote,
        bringOptions,
        participateOptions,
        categorySlug: primaryCategory,
        categorySlugs,
        speakers: speakers.length
          ? {
              create: speakers.map((speaker, index) => ({
                ...speaker,
                sortOrder: index,
              })),
            }
          : undefined,
        sessions: sessions.length
          ? {
              create: sessions.map((session, index) => ({
                ...session,
                sortOrder: index,
              })),
            }
          : undefined,
        tiers: tiers.length
          ? {
              create: tiers.map((tier, index) => ({
                name: tier.name,
                price: tier.price,
                seatsTotal: tier.seatsTotal,
                sortOrder: index,
              })),
            }
          : undefined,
      },
    });

    await createLaunchCoupon(created.id, user.id, formData);
  } catch (error) {
    return fieldError(error);
  }

  revalidatePath("/events");
  pingIndexNowInBackground(`/events/${slug}`);
  redirect(`/events/${slug}`);
}

const bookingSchema = z.object({
  eventId: z.string().min(1),
  tierId: z.string().trim().optional(),
  couponCode: z.string().trim().optional(),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Book at least 1 seat")
    .max(MAX_COMP_TICKETS, `Maximum ${MAX_COMP_TICKETS} tickets per booking.`),
  buyerName: z.string().trim().min(2, "Your name is required"),
  buyerEmail: z.string().trim().email("Enter a valid email"),
  buyerPhone: z.string().trim().optional(),
  referredBy: z
    .string()
    .trim()
    .max(120, "Keep \"Referred by\" under 120 characters")
    .optional(),
});

/**
 * Free events issue a confirmed ticket immediately; paid events create a PENDING
 * ticket and hand off to Stripe. Seats are only taken once payment is confirmed.
 */
export async function bookTicketAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let destination: string;

  try {
    const user = await requireUser();
    const parsed = bookingSchema.safeParse({
      eventId: formData.get("eventId"),
      tierId: formData.get("tierId") ?? undefined,
      couponCode: formData.get("couponCode") ?? undefined,
      quantity: formData.get("quantity") || 1,
      buyerName: formData.get("buyerName") || user.name,
      buyerEmail: formData.get("buyerEmail") || user.email,
      buyerPhone: formData.get("buyerPhone") ?? undefined,
      referredBy: formData.get("referredBy") ?? undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const event = await db.event.findUnique({
      where: { id: parsed.data.eventId },
      include: {
        tiers: { orderBy: { sortOrder: "asc" } },
        organizer: {
          select: {
            stripeAccountId: true,
            stripePayoutsEnabled: true,
            plan: true,
            planExpiresAt: true,
          },
        },
        club: { select: { premiumUntil: true } },
      },
    });
    if (!event) return { error: "This event no longer exists." };
    const foodChoice = String(formData.get("foodChoice") ?? "").trim();
    if (event.askFood && !isFoodChoice(foodChoice))
      return { error: "Pick a food preference so we can plan the catering." };
    if (event.minAge && formData.get("ageConfirmed") !== "on")
      return { error: `Tick the box: children under ${event.minAge} are not permitted.` };
    const extras = {
      foodChoice: event.askFood ? foodChoice : null,
      dietNote: event.askFood
        ? String(formData.get("dietNote") ?? "").trim().slice(0, 200) || null
        : null,
      question: event.askQuestions
        ? String(formData.get("question") ?? "").trim().slice(0, 500) || null
        : null,
    };
    if (event.status !== "APPROVED")
      return { error: "This event is not open for booking." };
    if (event.startsAt.getTime() < Date.now())
      return { error: "This event has already ended." };
    if (isSinglesOnly(event)) {
      const blocker = singlesBlocker(
        await db.meetupProfile.findUnique({
          where: { userId: user.id },
          select: { marital: true, status: true, adultConfirmedAt: true, age: true },
        }),
      );
      if (blocker) return { error: blocker };
    }

    /** One line per active ticket type: archived types do not block generic checkout. */
    const activeTiers = event.tiers.filter(
      (tier) => tier.kind !== "ARCHIVED" && tier.kind !== "ARCHIVED_SPONSOR",
    );
    const requested = activeTiers.length
      ? activeTiers.some((tier) => formData.has(`qty_${tier.id}`))
        ? activeTiers.map((tier) => ({
            tier,
            quantity: Number(formData.get(`qty_${tier.id}`) || 0),
          }))
        : activeTiers
            .filter((tier) => tier.id === parsed.data.tierId)
            .map((tier) => ({ tier, quantity: parsed.data.quantity }))
      : [{ tier: undefined, quantity: parsed.data.quantity }];
    if (requested.some((line) => !Number.isInteger(line.quantity) || line.quantity < 0))
      return { error: "Enter a whole number of tickets." };
    const lines = requested.filter((line) => line.quantity > 0);
    const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    if (!totalQuantity)
      return {
        error: activeTiers.length
          ? "Pick at least one ticket."
          : "Book at least 1 seat",
      };
    const maxTickets = maxTicketsPerBooking(
      parsed.data.couponCode
        ? await db.coupon.findUnique({
            where: { code: normalizeCouponCode(parsed.data.couponCode) },
            select: { tierLimits: true, eventId: true, active: true },
          })
        : null,
      event.id,
    );
    if (totalQuantity > maxTickets)
      return { error: `Maximum ${maxTickets} tickets per booking.` };

    const eventLeft = seatsLeft(event);
    if (!activeTiers.length && event.sourceId === null && eventLeft < totalQuantity)
      return { error: `Only ${eventLeft} seat(s) left for this event.` };
    const now = new Date();
    for (const line of lines) {
      if (line.tier && !tierOnSale(line.tier, now))
        return { error: `${line.tier.name} tickets are not on sale right now.` };
      if (line.tier && tierSeatsLeft(line.tier, event.tiers) < line.quantity)
        return {
          error: hidesSeatsLeft(event)
            ? `Not enough ${line.tier.name} seats left for that many — try fewer.`
            : `Only ${tierSeatsLeft(line.tier, event.tiers)} ${line.tier.name} seat(s) left.`,
        };
    }
    const poolLeft = pooledSeatsLeft(event, event.tiers);
    const ticketQuantity = lines
      .filter((line) => line.tier?.kind !== "SPONSOR")
      .reduce((sum, line) => sum + line.quantity, 0);
    if (poolLeft !== null && poolLeft < ticketQuantity)
      return { error: `Only ${poolLeft} seat(s) left for this event.` };

    const priced = lines.map((line) => {
      const unitPrice = line.tier ? effectiveTierPrice(line.tier, now) : event.price;
      return {
        ...line,
        unitMinor: toMinor(unitPrice),
        subtotalMinor: toMinor(unitPrice * line.quantity),
      };
    });
    const ticketLines = priced.map((line) => ({
      tierId: line.tier?.id ?? null,
      quantity: line.quantity,
      unitMinor: line.unitMinor,
    }));
    const subtotalMinor = priced.reduce((sum, line) => sum + line.subtotalMinor, 0);

    /** Credits the booking to the ambassador whose tracked link brought the buyer. */
    const promo = await resolveAmbassadorPromo({
      code:
        formData.get("promoCode") ||
        cookies().get(promoCookieName(event.id))?.value,
      eventId: event.id,
      buyerId: user.id,
    });

    const rawPayMethod = String(formData.get("payMethod") ?? "card");
    const isOfflineSubmission = isOfflineMethod(rawPayMethod);

    let discountMinor = 0;
    let couponId: string | null = null;
    let decayedCouponId: string | null = null;
    let eligibleMinor = priced.map((line) => line.subtotalMinor);
    let perLineDiscounts: number[] | null = null;
    if (parsed.data.couponCode) {
      const check = await checkCoupon({
        code: parsed.data.couponCode,
        scope: "TICKETS",
        userId: user.id,
        eventId: event.id,
        subtotalMinor,
        currency: event.currency,
        ticketLines,
      });
      if (!check.ok) return { error: check.error };
      eligibleMinor = couponEligibleMinor(check.coupon, ticketLines);
      if (isPerSeatFixedCoupon(check.coupon)) {
        perLineDiscounts = perSeatFixedLineDiscounts(check.coupon, ticketLines, event.currency);
        discountMinor = Math.min(
          perLineDiscounts.reduce((sum, n) => sum + n, 0),
          subtotalMinor,
        );
      } else if (
        check.coupon.discountKind === "PERCENT" &&
        check.coupon.amount > 0 &&
        check.coupon.amount < 100 &&
        !NO_DECAY_COUPONS.has(check.coupon.code)
      ) {
        const decay = await getOrStartCouponIpLock({
          couponId: check.coupon.id,
          couponCode: check.coupon.code,
          initialPct: check.coupon.amount,
          now,
        });
        if ((decay.expired || decay.currentPct <= 0) && !isOfflineSubmission) {
          return {
            error: `Coupon ${check.coupon.code} has collapsed to 0% and expired for your IP address/computer.`,
          };
        }
        const totalEligible = eligibleMinor.reduce((sum, n) => sum + n, 0);
        discountMinor = Math.min(Math.round((totalEligible * decay.currentPct) / 100), subtotalMinor);
        decayedCouponId = check.coupon.id;
      } else {
        discountMinor = Math.min(check.discountMinor, subtotalMinor);
      }
      couponId = check.coupon.id;
    }

    /**
     * The discount comes off the lines the code covers, in order (or per-line for
     * per-seat fixed codes), and the coupon is recorded on the first ticket only,
     * so one booking counts as one redemption.
     */
    let discountLeft = discountMinor;
    const premiumClub = clubIsPremium(event.club);
    const orderLines = priced.map((line, index) => {
      const lineDiscount = perLineDiscounts
        ? Math.min(perLineDiscounts[index] ?? 0, line.subtotalMinor)
        : Math.min(discountLeft, eligibleMinor[index]);
      discountLeft -= lineDiscount;
      const amountMinor = line.subtotalMinor - lineDiscount;
      return {
        ...line,
        amountMinor,
        /** Free organisers pay Godesi's service fee; paid plans and Premium clubs keep the whole ticket. */
        feeMinor: premiumClub ? 0 : platformFeeMinor(amountMinor, event.organizer),
        couponId: index === 0 ? couponId : null,
        discountMinor: index === 0 ? discountMinor : 0,
      };
    });
    const amountMinor = orderLines.reduce((sum, line) => sum + line.amountMinor, 0);
    const feeMinor = orderLines.reduce((sum, line) => sum + line.feeMinor, 0);

    /** Zelle/Venmo: the buyer says what they sent; tickets stay pending until the organiser approves. */
    const payMethod = String(formData.get("payMethod") ?? "card");
    const offline = amountMinor > 0 && isOfflineMethod(payMethod) ? payMethod : null;
    let paidClaimMinor: number | null = null;
    if (amountMinor > 0 && payMethod !== "card") {
      if (!offline || !offlinePayTo(event, payMethod))
        return { error: "This event doesn't take that payment method — pay by card instead." };
      if (formData.get("confirmedWithOrganizer") !== "on")
        return { error: "Tick the box to confirm you arranged the payment with the organiser." };
      const claimed = Number(String(formData.get("paidAmount") ?? "").replace(/[$,\s]/g, ""));
      if (!Number.isFinite(claimed) || claimed <= 0)
        return { error: "Enter how much you sent." };
      if (claimed > 1_000_000) return { error: "That amount is too high — check the figure." };
      paidClaimMinor = toMinor(claimed);
      const openClaims = await db.ticket.count({
        where: { eventId: event.id, userId: user.id, status: "PENDING", paidClaimMinor: { not: null } },
      });
      if (openClaims >= MAX_OPEN_OFFLINE_CLAIMS)
        return {
          error: "You already have Zelle/Venmo bookings waiting for the organiser. Please wait for them to confirm.",
        };
    }

    const tickets = await db.$transaction(async (tx) => {
      const assignedQuantity = orderLines
        .filter((line) => line.tier && parseAssignedBalconySeat(line.tier.name))
        .reduce((sum, line) => sum + line.quantity, 0);
      for (const line of orderLines) {
        if (!line.tier || !parseAssignedBalconySeat(line.tier.name)) continue;
        const claimed = await tx.ticketTier.updateMany({
          where: {
            id: line.tier.id,
            seatsBooked: { lte: line.tier.seatsTotal - line.quantity },
          },
          data: { seatsBooked: { increment: line.quantity } },
        });
        if (claimed.count !== 1) {
          throw new Error(`${line.tier.name} was just selected by another guest. Pick another seat.`);
        }
      }
      if (assignedQuantity) {
        await tx.event.update({
          where: { id: event.id },
          data: { seatsBooked: { increment: assignedQuantity } },
        });
      }
      return Promise.all(
        orderLines.map((line) =>
          tx.ticket.create({
          data: {
            code: ticketCode(),
            eventId: event.id,
            tierId: line.tier?.id ?? null,
            couponId: line.couponId,
            discountMinor: line.discountMinor,
            userId: user.id,
            buyerName: parsed.data.buyerName,
            buyerEmail: parsed.data.buyerEmail,
            buyerPhone: parsed.data.buyerPhone || null,
            referredBy: event.askReferredBy
              ? parsed.data.referredBy || null
              : null,
            ...extras,
            ambassadorId: promo?.ambassadorId ?? null,
            promoCode: promo?.code ?? null,
            quantity: line.quantity,
            amountMinor: line.amountMinor,
            currency: event.currency,
            platformFeeMinor: line.feeMinor,
            provider: amountMinor === 0 ? "free" : offline ?? "stripe",
          },
          }),
        ),
      );
    });
    if (offline) {
      const payGroup = tickets[0].id;
      await db.$transaction([
        db.ticket.updateMany({
          where: { id: { in: tickets.map((ticket) => ticket.id) } },
          data: { payGroup },
        }),
        db.ticket.update({ where: { id: payGroup }, data: { paidClaimMinor } }),
      ]);
      await sendOfflineClaimEmails(payGroup).catch(() => undefined);
    }
    const ticketsPage =
      tickets.length === 1 ? `/tickets/${tickets[0].code}` : "/dashboard/tickets?booked=1";

    if (amountMinor === 0) {
      for (const ticket of tickets) {
        await confirmTicket({
          ticketId: ticket.id,
          provider: "free",
          reference: `free_${ticket.id}`,
          amountMinor: 0,
          currency: event.currency,
        });
      }
      destination = ticketsPage;
    } else if (offline) {
      destination = `/tickets/${tickets[0].code}?offline=1`;
    } else {
      const ticketIds = tickets.map((ticket) => ticket.id);
      if (!stripeEnabled()) {
        await releaseAssignedBalconyReservations(ticketIds);
        return {
          error: "Ticket payments are not configured yet. Please try later.",
        };
      }

      const summary = orderLines
        .map((line) => `${line.tier ? `${line.tier.name} × ` : ""}${line.quantity}`)
        .join(", ");

      /**
       * When the organiser has connected Stripe, the buyer pays them directly and
       * Godesi keeps its service fee; otherwise the charge stays on Godesi.
       */
      const destinationAccount = payoutAccount(event.organizer);
      const cardFee = cardFeeMinor(amountMinor, event.currency);
      let session;
      try {
        session = await getStripe().checkout.sessions.create({
          mode: "payment",
          /** 31m hold (just above Stripe's 30m minimum to avoid clock-skew rejection). */
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
          customer_email: parsed.data.buyerEmail,
          client_reference_id: user.id,
          metadata: {
            kind: "ticket",
            ticketId: tickets[0].id,
            ticketIds: ticketIds.join(","),
            eventId: event.id,
            ...(cardFee ? { cardFeeMinor: String(cardFee) } : {}),
          },
          ...(destinationAccount
            ? {
                payment_intent_data: {
                  /** The platform pays Stripe on destination charges, so it keeps the card surcharge too. */
                  ...(feeMinor + cardFee > 0
                    ? { application_fee_amount: feeMinor + cardFee }
                    : {}),
                  transfer_data: { destination: destinationAccount },
                },
              }
            : {}),
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: event.currency.toLowerCase(),
                /** Charged as one line so a coupon discount is reflected exactly. */
                unit_amount: amountMinor,
                product_data: {
                  name: `${event.title} — ${summary} seat(s)`,
                  description: `${event.venue}, ${event.city}${
                    discountMinor ? " · coupon applied" : ""
                  }`,
                },
              },
            },
            ...(cardFee
              ? [
                  {
                    quantity: 1,
                    price_data: {
                      currency: event.currency.toLowerCase(),
                      unit_amount: cardFee,
                      product_data: {
                        name: `Card processing fee (${CARD_FEE_LABEL})`,
                        description:
                          "Charged by the payment gateway (Stripe), not by GoDesi.com or the organiser. Pay by Zelle or Venmo to skip it.",
                      },
                    },
                  },
                ]
              : []),
          ],
          success_url: `${siteUrl()}/tickets/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${siteUrl()}/events/${event.slug}?error=cancelled`,
        });
      } catch (stripeError) {
        await releaseAssignedBalconyReservations(ticketIds);
        throw stripeError;
      }

      if (!session.url) {
        await releaseAssignedBalconyReservations(ticketIds);
        return { error: "We could not start the payment. Please try again." };
      }
      await db.$transaction(
        ticketIds.map((ticketId, index) =>
          db.ticket.updateMany({
            where: { id: ticketId, status: "PENDING" },
            data: {
              reference: index === 0 ? session.id : `${session.id}:${index + 1}`,
            },
          }),
        ),
      );
      destination = session.url;
    }
    if (decayedCouponId && (amountMinor === 0 || Boolean(offline))) {
      await markCouponIpLockClaimed(decayedCouponId);
    }
  } catch (error) {
    return fieldError(error);
  }

  revalidatePath("/events");
  redirect(destination);
}

const proofSchema = z.object({
  eventId: z.string().min(1),
  partnerBannerUrl: optionalUrl,
  partnerStandeeUrl: optionalUrl,
  partnerSalesUrl: optionalUrl,
});

/**
 * Organiser evidence for the promotion partnership: the banner and standee in
 * place, plus a ticket-sales screenshot. Uploading resets the request to
 * REQUESTED so staff re-check it before the event is featured again.
 */
export async function submitPartnerProofAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const parsed = proofSchema.safeParse({
      eventId: formData.get("eventId"),
      partnerBannerUrl: formData.get("partnerBannerUrl") ?? undefined,
      partnerStandeeUrl: formData.get("partnerStandeeUrl") ?? undefined,
      partnerSalesUrl: formData.get("partnerSalesUrl") ?? undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const event = await db.event.findUnique({
      where: { id: parsed.data.eventId },
    });
    if (!event) return { error: "This event no longer exists." };
    if (event.organizerId !== user.id && !can(user, "events")) {
      return { error: "Only the organiser can upload proof for this event." };
    }
    if (event.partnerStatus === "NONE") {
      return { error: "Join the Godesi promotion partnership first." };
    }
    if (!parsed.data.partnerBannerUrl && !parsed.data.partnerStandeeUrl) {
      return { error: "Add at least the banner or standee photo." };
    }

    await db.event.update({
      where: { id: event.id },
      data: {
        partnerBannerUrl:
          parsed.data.partnerBannerUrl ?? event.partnerBannerUrl,
        partnerStandeeUrl:
          parsed.data.partnerStandeeUrl ?? event.partnerStandeeUrl,
        partnerSalesUrl: parsed.data.partnerSalesUrl ?? event.partnerSalesUrl,
        partnerProofAt: new Date(),
        partnerStatus:
          event.partnerStatus === "APPROVED" ? "APPROVED" : "REQUESTED",
      },
    });
  } catch (error) {
    return fieldError(error);
  }

  revalidatePath("/events");
  return { success: "Thanks — the Godesi team will verify your photos." };
}

/** Staff decision on a partnership request; approval turns the promotion on. */
export async function reviewPartnerAction(formData: FormData) {
  const user = await requireUser();
  if (!can(user, "events")) throw new Error("FORBIDDEN");

  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    throw new Error("Unknown decision");
  }

  await db.event.update({
    where: { id },
    data: {
      partnerStatus: decision,
      partnerNote:
        String(formData.get("partnerNote") ?? "").slice(0, 500) || null,
    },
  });

  revalidatePath("/events");
  revalidatePath(`/admin/events/${id}`);
}

export async function cancelEventAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const event = await db.event.findUnique({ where: { id } });
  if (!event || (event.organizerId !== user.id && !can(user, "events"))) {
    throw new Error("FORBIDDEN");
  }
  await db.event.update({ where: { id }, data: { status: "REJECTED" } });
  revalidatePath("/events");
  revalidatePath("/dashboard/events");
}

/** Keeps the event's own seat and price columns in step with its ticket types. */
async function syncEventFromTiers(
  eventId: string,
  options?: { preservePoolCap?: boolean },
) {
  const [event, tiers] = await Promise.all([
    db.event.findUnique({ where: { id: eventId }, select: { seatsTotal: true } }),
    db.ticketTier.findMany({ where: { eventId } }),
  ]);
  const isArchived = (kind: string) =>
    kind === "ARCHIVED" || kind === "ARCHIVED_SPONSOR";
  const active = tiers.filter((tier) => !isArchived(tier.kind));
  if (!active.length) return;
  const archivedBooked = tiers
    .filter((tier) => isArchived(tier.kind))
    .reduce((sum, tier) => sum + tier.seatsBooked, 0);
  const computedTotal =
    active.reduce((sum, tier) => sum + tier.seatsTotal, 0) + archivedBooked;
  const seatsBooked = tiers.reduce((sum, tier) => sum + tier.seatsBooked, 0);
  const seatsTotal =
    options?.preservePoolCap && event && event.seatsTotal < computedTotal
      ? Math.max(event.seatsTotal, seatsBooked)
      : computedTotal;
  await db.event.update({
    where: { id: eventId },
    data: {
      seatsTotal,
      seatsBooked,
      price: Math.min(...active.map((tier) => tier.price)),
    },
  });
}

async function ownedEvent(id: string) {
  const user = await requireUser();
  const event = await db.event.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      organizerId: true,
      currency: true,
      payoutTermsAt: true,
      timeZone: true,
    },
  });
  if (!event || (event.organizerId !== user.id && !can(user, "events"))) {
    throw new Error("FORBIDDEN");
  }
  return { ...event, isEventsStaff: can(user, "events") };
}

function isValidIsoDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const isoDateField = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || isValidIsoDate(v),
    "Enter a valid sale date (YYYY-MM-DD).",
  );

function addOneCalendarDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

function requiredInt(label: string) {
  return z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .refine(
      (v) => Number.isFinite(Number(v)) && Number.isInteger(Number(v)),
      `${label[0].toUpperCase()}${label.slice(1)} must be a whole number.`,
    )
    .transform((v) => Number(v));
}

const isoTimeField = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
    "Enter a valid sale time (HH:MM).",
  );

function resolveSaleWindow(
  salesStart: string,
  salesStartTime: string,
  salesEnd: string,
  salesEndTime: string,
  zone: string,
): { salesStart: Date | null; salesEnd: Date | null; error?: string } {
  if (salesStartTime && !salesStart) {
    return { salesStart: null, salesEnd: null, error: "Pick a sale start date when setting a start time." };
  }
  if (salesEndTime && !salesEnd) {
    return { salesStart: null, salesEnd: null, error: "Pick a sale end date when setting an end time." };
  }
  const start = salesStart
    ? instantFrom(salesStart, salesStartTime || "00:00", zone)
    : null;
  const end = salesEnd
    ? salesEndTime
      ? instantFrom(salesEnd, salesEndTime, zone)
      : instantFrom(addOneCalendarDay(salesEnd), "00:00", zone)
    : null;
  if (start && end && end <= start) {
    return {
      salesStart: null,
      salesEnd: null,
      error: "Sale end date & time must be after the sale start date & time.",
    };
  }
  return { salesStart: start, salesEnd: end };
}

const tierSchema = z.object({
  name: z.string().trim().min(1, "Name the ticket type.").max(80),
  price: requiredInt("a price")
    .refine((n) => n >= 0, "A price cannot be negative.")
    .refine((n) => n <= 1_000_000, "That price is too high — check the figure."),
  seatsTotal: requiredInt("total seats")
    .refine((n) => n >= 0, "Seats cannot be negative.")
    .refine((n) => n <= 200_000, "That is more seats than any venue holds."),
  salesStart: isoDateField.optional().default(""),
  salesStartTime: isoTimeField.optional().default(""),
  salesEnd: isoDateField.optional().default(""),
  salesEndTime: isoTimeField.optional().default(""),
});

/**
 * Adds or edits one ticket type after the event is live, so an organiser can
 * open a second batch — an online seat, a couple pass, a free RSVP row — without
 * reposting the event.
 */
export async function saveTicketTypeAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let event;
  try {
    event = await ownedEvent(String(formData.get("eventId") ?? ""));
  } catch (error) {
    return fieldError(error);
  }
  const parsed = tierSchema.safeParse({
    name: formData.get("name"),
    price: String(formData.get("price") ?? ""),
    seatsTotal: String(formData.get("seatsTotal") ?? ""),
    salesStart: String(formData.get("salesStart") ?? ""),
    salesStartTime: String(formData.get("salesStartTime") ?? ""),
    salesEnd: String(formData.get("salesEnd") ?? ""),
    salesEndTime: String(formData.get("salesEndTime") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const zone = event.timeZone || LEGACY_EVENT_ZONE;
  const windowResult = resolveSaleWindow(
    parsed.data.salesStart,
    parsed.data.salesStartTime,
    parsed.data.salesEnd,
    parsed.data.salesEndTime,
    zone,
  );
  if (windowResult.error) return { error: windowResult.error };
  const { salesStart, salesEnd } = windowResult;
  const tierData = {
    name: parsed.data.name,
    price: parsed.data.price,
    seatsTotal: parsed.data.seatsTotal,
    salesStart,
    salesEnd,
    soldOut: formData.get("soldOut") === "on",
    hidden: formData.get("hidden") === "on",
  };
  const tierId = String(formData.get("tierId") ?? "");
  const existingTier = tierId
    ? await db.ticketTier.findUnique({ where: { id: tierId } })
    : null;
  if (tierId && (!existingTier || existingTier.eventId !== event.id)) {
    return { error: "Ticket type not found." };
  }
  if (
    parsed.data.seatsTotal < 1 &&
    !(existingTier && existingTier.seatsTotal === 0)
  ) {
    return { error: "A ticket type needs at least one seat." };
  }
  // Free online events skip the payout terms at posting, so the first paid
  // ticket type added by an organiser collects them. Admins/staff and edits to
  // already-paid tiers are never blocked by this checkbox.
  const firstPaid = parsed.data.price > 0 && !event.payoutTermsAt;
  const needsTermsCheckbox =
    firstPaid &&
    !event.isEventsStaff &&
    (!existingTier || existingTier.price === 0);
  if (needsTermsCheckbox && formData.get("acceptPayoutTerms") !== "on") {
    return {
      error:
        "To sell paid tickets, tick that you understand how ticket money and fees are handled.",
    };
  }

  const clash = await db.ticketTier.findFirst({
    where: {
      eventId: event.id,
      kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] },
      name: { equals: parsed.data.name, mode: "insensitive" },
      ...(tierId ? { id: { not: tierId } } : {}),
    },
    select: { id: true },
  });
  if (clash) {
    return {
      error: `You already have a ticket type called ${parsed.data.name}.`,
    };
  }
  if (existingTier) {
    if (
      parsed.data.seatsTotal < existingTier.seatsBooked &&
      parsed.data.seatsTotal < existingTier.seatsTotal
    ) {
      return {
        error: `${existingTier.seatsBooked} seat(s) are already booked on ${existingTier.name}, so it cannot hold fewer.`,
      };
    }
    await db.ticketTier.update({ where: { id: existingTier.id }, data: tierData });
  } else {
    const count = await db.ticketTier.count({
      where: { eventId: event.id, kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] } },
    });
    if (count >= MAX_TIERS) {
      return { error: `An event can have ${MAX_TIERS} ticket types.` };
    }
    await db.ticketTier.create({
      data: { ...tierData, eventId: event.id, sortOrder: count },
    });
  }

  if (firstPaid && formData.get("acceptPayoutTerms") === "on") {
    await db.event.update({
      where: { id: event.id },
      data: { payoutTermsAt: new Date() },
    });
  }
  await syncEventFromTiers(event.id, {
    preservePoolCap: Boolean(
      existingTier && parsed.data.seatsTotal === existingTier.seatsTotal,
    ),
  });
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/admin/events/${event.id}`);
  return { success: `Saved ${parsed.data.name}.` };
}

export type BulkTicketTierInput = {
  tierId: string;
  name: string;
  price: string;
  seatsTotal: string;
  salesStart: string;
  salesStartTime?: string;
  salesEnd: string;
  salesEndTime?: string;
  soldOut: boolean;
  hidden: boolean;
  acceptPayoutTerms?: boolean;
};

/**
 * Immediately stops or resumes ticket sales across all active (non-sponsor)
 * ticket tiers for an event.
 */
export async function setEventTicketSalesPausedAction(
  eventId: string,
  paused: boolean,
): Promise<ActionState> {
  let event;
  try {
    event = await ownedEvent(eventId);
  } catch (error) {
    return fieldError(error);
  }
  const activeTiers = await db.ticketTier.findMany({
    where: {
      eventId: event.id,
      kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR", "SPONSOR"] },
    },
    select: { id: true, salesEnd: true },
  });
  if (!activeTiers.length) {
    return { error: "Add at least one ticket type before stopping or resuming ticket sales." };
  }
  await db.ticketTier.updateMany({
    where: {
      eventId: event.id,
      kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR", "SPONSOR"] },
    },
    data: { soldOut: paused },
  });
  await syncEventFromTiers(event.id, { preservePoolCap: true });
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/admin/events/${event.id}`);
  if (paused) {
    return {
      success: `Stopped ticket sales for all ${activeTiers.length} ticket type${activeTiers.length === 1 ? "" : "s"}. Buyers now see Sold out.`,
    };
  }
  const now = new Date();
  const stillEnded = activeTiers.filter((t) => t.salesEnd && t.salesEnd <= now).length;
  return {
    success:
      stillEnded > 0
        ? `Resumed ticket sales (${stillEnded} tier${stillEnded === 1 ? "" : "s"} still have a past sale end date/time).`
        : `Resumed ticket sales for all ${activeTiers.length} ticket type${activeTiers.length === 1 ? "" : "s"}.`,
  };
}

/**
 * Saves one or more existing ticket types in a single round-trip without
 * navigating away or resetting scroll position.
 */
export async function saveTicketTypesBulkAction(
  eventId: string,
  rows: BulkTicketTierInput[],
): Promise<ActionState> {
  let event;
  try {
    event = await ownedEvent(eventId);
  } catch (error) {
    return fieldError(error);
  }
  if (!rows.length) {
    return { success: "No changes to save." };
  }

  const zone = event.timeZone || LEGACY_EVENT_ZONE;
  const existingTiers = await db.ticketTier.findMany({
    where: {
      eventId: event.id,
      kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] },
    },
  });
  const byId = new Map(existingTiers.map((t) => [t.id, t]));

  const validated: Array<{
    existing: (typeof existingTiers)[number];
    data: {
      name: string;
      price: number;
      seatsTotal: number;
      salesStart: Date | null;
      salesEnd: Date | null;
      soldOut: boolean;
      hidden: boolean;
    };
    acceptPayoutTerms: boolean;
  }> = [];

  for (const row of rows) {
    const existing = byId.get(row.tierId);
    if (!existing) {
      return { error: "One of the ticket types could not be found. Refresh and try again." };
    }
    const parsed = tierSchema.safeParse({
      name: row.name,
      price: String(row.price ?? ""),
      seatsTotal: String(row.seatsTotal ?? ""),
      salesStart: String(row.salesStart ?? ""),
      salesStartTime: String(row.salesStartTime ?? ""),
      salesEnd: String(row.salesEnd ?? ""),
      salesEndTime: String(row.salesEndTime ?? ""),
    });
    if (!parsed.success) {
      return { error: `${existing.name}: ${parsed.error.issues[0].message}` };
    }
    const windowResult = resolveSaleWindow(
      parsed.data.salesStart,
      parsed.data.salesStartTime,
      parsed.data.salesEnd,
      parsed.data.salesEndTime,
      zone,
    );
    if (windowResult.error) {
      return { error: `${parsed.data.name}: ${windowResult.error}` };
    }
    const { salesStart, salesEnd } = windowResult;
    if (parsed.data.seatsTotal < 1 && existing.seatsTotal !== 0) {
      return { error: `${parsed.data.name}: A ticket type needs at least one seat.` };
    }
    if (
      parsed.data.seatsTotal < existing.seatsBooked &&
      parsed.data.seatsTotal < existing.seatsTotal
    ) {
      return {
        error: `${existing.seatsBooked} seat(s) are already booked on ${existing.name}, so it cannot hold fewer.`,
      };
    }
    const firstPaid = parsed.data.price > 0 && !event.payoutTermsAt;
    const needsTermsCheckbox =
      firstPaid && !event.isEventsStaff && existing.price === 0;
    if (needsTermsCheckbox && !row.acceptPayoutTerms) {
      return {
        error:
          "To sell paid tickets, tick that you understand how ticket money and fees are handled.",
      };
    }
    validated.push({
      existing,
      data: {
        name: parsed.data.name,
        price: parsed.data.price,
        seatsTotal: parsed.data.seatsTotal,
        salesStart,
        salesEnd,
        soldOut: Boolean(row.soldOut),
        hidden: Boolean(row.hidden),
      },
      acceptPayoutTerms: Boolean(row.acceptPayoutTerms),
    });
  }

  // Check that none of the edited rows clash with another active tier's name.
  const updatedNameById = new Map(
    existingTiers.map((t) => [t.id, t.name.trim().toLowerCase()]),
  );
  for (const item of validated) {
    updatedNameById.set(item.existing.id, item.data.name.trim().toLowerCase());
  }
  const allEntries = Array.from(updatedNameById.entries());
  for (const item of validated) {
    const lower = item.data.name.trim().toLowerCase();
    const hasClash = allEntries.some(
      ([id, name]) => id !== item.existing.id && name === lower,
    );
    if (hasClash) {
      return {
        error: `You already have a ticket type called ${item.data.name}.`,
      };
    }
  }

  await db.$transaction(
    validated.map((item) =>
      db.ticketTier.update({
        where: { id: item.existing.id },
        data: item.data,
      }),
    ),
  );

  if (
    !event.payoutTermsAt &&
    validated.some((item) => item.data.price > 0 && item.acceptPayoutTerms)
  ) {
    await db.event.update({
      where: { id: event.id },
      data: { payoutTermsAt: new Date() },
    });
  }

  const allSeatsUnchanged = validated.every(
    (item) => item.data.seatsTotal === item.existing.seatsTotal,
  );
  await syncEventFromTiers(event.id, { preservePoolCap: allSeatsUnchanged });
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/admin/events/${event.id}`);

  return {
    success:
      validated.length === 1
        ? `Saved ${validated[0].data.name}.`
        : `Saved ${validated.length} ticket types.`,
  };
}

/** Moves a ticket type up or down in display order. */
export async function moveTicketTypeAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let event;
  try {
    event = await ownedEvent(String(formData.get("eventId") ?? ""));
  } catch (error) {
    return fieldError(error);
  }
  const tierId = String(formData.get("tierId") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (direction !== "up" && direction !== "down") {
    return { error: "Invalid move direction." };
  }
  const tiers = await db.ticketTier.findMany({
    where: {
      eventId: event.id,
      kind: { notIn: ["ARCHIVED", "ARCHIVED_SPONSOR"] },
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const index = tiers.findIndex((t) => t.id === tierId);
  if (index === -1) return { error: "Ticket type not found." };
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= tiers.length) {
    return { success: "Already at the edge." };
  }
  const reordered = [...tiers];
  const [moved] = reordered.splice(index, 1);
  reordered.splice(target, 0, moved);
  await db.$transaction(
    reordered.map((tier, sortOrder) =>
      db.ticketTier.update({
        where: { id: tier.id },
        data: { sortOrder },
      }),
    ),
  );
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/admin/events/${event.id}`);
  return { success: "Updated ticket order." };
}

/** Removes a ticket type; archives it if bookings exist so buyers keep their tickets. */
export async function removeTicketTypeAction(
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let event;
  try {
    event = await ownedEvent(String(formData.get("eventId") ?? ""));
  } catch (error) {
    return fieldError(error);
  }
  const tier = await db.ticketTier.findUnique({
    where: { id: String(formData.get("tierId") ?? "") },
  });
  if (!tier || tier.eventId !== event.id)
    return { error: "Ticket type not found." };
  const ticketRows = await db.ticket.count({ where: { tierId: tier.id } });
  if (tier.seatsBooked > 0 || ticketRows > 0) {
    await db.ticketTier.update({
      where: { id: tier.id },
      data: {
        kind: tier.kind === "SPONSOR" ? "ARCHIVED_SPONSOR" : "ARCHIVED",
      },
    });
    await syncEventFromTiers(event.id, { preservePoolCap: true });
    revalidatePath(`/events/${event.slug}`);
    revalidatePath("/dashboard/tickets");
    revalidatePath(`/admin/events/${event.id}`);
    return {
      success: `${tier.name} removed from the event page (${tier.seatsBooked} sold ticket(s) kept intact).`,
    };
  }
  await db.ticketTier.delete({ where: { id: tier.id } });
  await syncEventFromTiers(event.id, { preservePoolCap: true });
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/dashboard/tickets");
  revalidatePath(`/admin/events/${event.id}`);
  return { success: `${tier.name} removed.` };
}

/**
 * Organisers and staff can remove an event. One with paid tickets is hidden
 * instead, so buyers keep their tickets and receipts.
 */
export async function deleteEventAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("eventId") ?? "");
  const event = await db.event.findUnique({
    where: { id },
    select: { id: true, slug: true, organizerId: true },
  });
  if (!event) redirect("/events");
  if (event.organizerId !== user.id && !can(user, "events"))
    throw new Error("Only the organiser can delete this event.");

  /** A pending Zelle/Venmo claim means a buyer may have sent money: keep it in the approval queue. */
  const paid = await db.ticket.count({
    where: {
      eventId: event.id,
      OR: [
        { status: "CONFIRMED", amountMinor: { gt: 0 } },
        { status: "PENDING", payGroup: { not: null } },
      ],
    },
  });
  if (paid) {
    await db.event.update({ where: { id: event.id }, data: { status: "REJECTED", featured: false } });
  } else {
    await db.event.delete({ where: { id: event.id } });
  }
  revalidatePath("/events");
  revalidatePath("/");
  redirect(paid ? "/dashboard/tickets?cancelled=1" : "/dashboard/tickets?deleted=1");
}

export type TicketCouponPreview =
  | {
      ok: true;
      code: string;
      label: string;
      discountMinor: number;
      percent: number | null;
      /** Ticket types the code covers, each for at most `maxQuantity` tickets (null = every type, no cap). */
      tierLimits: { tierId: string; maxQuantity: number }[] | null;
      decay?: {
        initialPct: number;
        currentPct: number;
        firstSeenAtMs: number;
        expiresAtMs: number;
        eligibleMinor: number;
      };
    }
  | { ok: false; error: string };

/** Prices a coupon against the tickets picked so far, so the form can show the discount before Stripe. */
export async function previewTicketCouponAction(input: {
  eventId: string;
  code: string;
  lines: { tierId: string | null; quantity: number }[];
}): Promise<TicketCouponPreview> {
  const user = await requireUser();
  const event = await db.event.findUnique({
    where: { id: input.eventId },
    select: {
      id: true,
      price: true,
      currency: true,
      tiers: {
        select: { id: true, name: true, price: true, salesStart: true, salesEnd: true, kind: true },
      },
    },
  });
  if (!event) return { ok: false, error: "This event no longer exists." };
  const ticketLines = input.lines.flatMap((line) => {
    const quantity = Math.max(0, Math.min(MAX_COMP_TICKETS, Math.floor(Number(line.quantity) || 0)));
    if (!quantity) return [];
    const tier = line.tierId ? event.tiers.find((item) => item.id === line.tierId) : null;
    if (line.tierId && !tier) return [];
    return [{ tierId: tier?.id ?? null, quantity, unitMinor: toMinor(tier ? effectiveTierPrice(tier) : event.price) }];
  });
  const subtotalMinor = ticketLines.reduce((sum, line) => sum + line.quantity * line.unitMinor, 0);
  if (!subtotalMinor) return { ok: false, error: "Pick a paid ticket to use a coupon." };
  const check = await checkCoupon({
    code: input.code,
    scope: "TICKETS",
    userId: user.id,
    eventId: event.id,
    subtotalMinor,
    currency: event.currency,
    ticketLines,
  });
  if (!check.ok) return check;
  const limits = couponTierLimits(check.coupon);
  if (
    check.coupon.discountKind === "PERCENT" &&
    check.coupon.amount > 0 &&
    check.coupon.amount < 100 &&
    !NO_DECAY_COUPONS.has(check.coupon.code)
  ) {
    const decay = await getOrStartCouponIpLock({
      couponId: check.coupon.id,
      couponCode: check.coupon.code,
      initialPct: check.coupon.amount,
    });
    if (decay.expired || decay.currentPct <= 0) {
      return {
        ok: false,
        error: `Coupon ${check.coupon.code} has collapsed to 0% and expired for your IP address/computer.`,
      };
    }
    const eligibleTotal = couponEligibleMinor(check.coupon, ticketLines).reduce((sum, n) => sum + n, 0);
    const discountMinor = Math.min(Math.round((eligibleTotal * decay.currentPct) / 100), subtotalMinor);
    return {
      ok: true,
      code: check.coupon.code,
      label: `${decay.currentPct}% off (drops 1%/min)`,
      discountMinor,
      percent: decay.currentPct,
      tierLimits: limits.length
        ? limits.map(({ tierId, maxQuantity }) => ({ tierId, maxQuantity }))
        : null,
      decay: {
        initialPct: decay.initialPct,
        currentPct: decay.currentPct,
        firstSeenAtMs: decay.firstSeenAtMs,
        expiresAtMs: decay.expiresAtMs,
        eligibleMinor: eligibleTotal,
      },
    };
  }
  return {
    ok: true,
    code: check.coupon.code,
    label: describeCoupon(check.coupon),
    discountMinor: Math.min(check.discountMinor, subtotalMinor),
    percent: check.coupon.discountKind === "PERCENT" ? check.coupon.amount : null,
    tierLimits: limits.length
      ? limits.map(({ tierId, maxQuantity }) => ({ tierId, maxQuantity }))
      : null,
  };
}

export type TicketOfferResult =
  | { ok: true; offerId: string; offeredMinor: number; currency: string }
  | { ok: false; error: string };

/** Buyer submits a custom price offer for tickets; organizer can come back to confirm or counter. */
export async function submitTicketOfferAction(input: {
  eventId: string;
  name: string;
  phone?: string;
  notes?: string;
  offeredMajor: number;
  lines: { tierId: string | null; quantity: number }[];
}): Promise<TicketOfferResult> {
  const user = await requireUser();
  const name = String(input.name ?? "").trim().slice(0, 120);
  const phone = String(input.phone ?? "").trim().slice(0, 40) || null;
  const notes = String(input.notes ?? "").trim().slice(0, 500) || null;
  if (!name) {
    return { ok: false, error: "Enter your name so the organizer can get back to you." };
  }
  const offeredMajor = Number(input.offeredMajor);
  if (!Number.isFinite(offeredMajor) || offeredMajor < 1 || offeredMajor > 100_000) {
    return { ok: false, error: "Enter a valid offer price (at least 1)." };
  }
  const event = await db.event.findUnique({
    where: { id: input.eventId },
    include: {
      organizer: { select: { email: true, name: true } },
      tiers: true,
    },
  });
  if (!event || event.status !== "APPROVED") {
    return { ok: false, error: "This event is not open for offers." };
  }
  const now = new Date();
  const normalized: Array<{ tierId: string | null; name: string; quantity: number; unitMinor: number }> = [];
  let listTotalMinor = 0;
  for (const line of input.lines) {
    const qty = Math.floor(Number(line.quantity) || 0);
    if (qty < 1 || qty > 50) continue;
    if (line.tierId) {
      const tier = event.tiers.find((t) => t.id === line.tierId);
      if (!tier || !tierOnSale(tier, now)) {
        return { ok: false, error: "One or more selected tickets are not currently on sale." };
      }
      const unitMinor = toMinor(effectiveTierPrice(tier, now));
      listTotalMinor += unitMinor * qty;
      normalized.push({ tierId: tier.id, name: tier.name, quantity: qty, unitMinor });
    } else {
      const unitMinor = toMinor(event.price);
      listTotalMinor += unitMinor * qty;
      normalized.push({ tierId: null, name: event.title, quantity: qty, unitMinor });
    }
  }
  if (!normalized.length) {
    return { ok: false, error: "Pick at least one ticket before submitting an offer." };
  }

  const recentFromUser = await db.eventTicketOffer.count({
    where: {
      userId: user.id,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recentFromUser >= 5) {
    return { ok: false, error: "Too many offers submitted recently. Please wait before sending another." };
  }

  const offeredMinor = toMinor(offeredMajor);
  const itemsSummary = normalized.map((i) => `${i.quantity} × ${i.name}`).join(", ");
  const offer = await db.eventTicketOffer.create({
    data: {
      eventId: event.id,
      userId: user.id,
      name,
      email: user.email,
      phone,
      offeredMinor,
      listTotalMinor,
      currency: event.currency,
      itemsSummary,
      itemsJson: JSON.stringify(normalized),
      notes,
    },
  });

  const offerStr = formatMinor(offeredMinor, event.currency);
  const listStr = formatMinor(listTotalMinor, event.currency);
  const dashUrl = `${siteUrl()}/dashboard/tickets#ticket-offers`;
  const recipients = new Set<string>([event.organizer.email.toLowerCase()]);
  if (event.slug === "new-year-eves-party-2027-edison" || event.slug === "singles-new-years-eve-party-2027-nj") {
    recipients.add("rachi742000@yahoo.com");
    recipients.add("anil.bizwiz@gmail.com");
  }

  await Promise.allSettled([
    sendEmail({
      to: user.email,
      subject: `Offer received: ${offerStr} for ${event.title}`,
      html: `<p>Hi ${escapeHtml(name)},</p>
        <p>We received your price offer of <strong>${escapeHtml(offerStr)}</strong> (list ${escapeHtml(listStr)}) for <strong>${escapeHtml(event.title)}</strong> (${escapeHtml(itemsSummary)}).</p>
        <p>The event organizer will review your offer and can come back to confirm or counter.</p>`,
    }),
    ...Array.from(recipients).map((to) =>
      sendEmail({
        to,
        replyTo: user.email,
        subject: `New ticket price offer: ${offerStr} (${name}) — ${event.title}`,
        html: `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(user.email)}${phone ? ` · ${escapeHtml(phone)}` : ""}) submitted a ticket price offer for <strong>${escapeHtml(event.title)}</strong>:</p>
          <ul>
            <li><strong>Tickets:</strong> ${escapeHtml(itemsSummary)}</li>
            <li><strong>List price:</strong> ${escapeHtml(listStr)}</li>
            <li><strong>Offered price:</strong> ${escapeHtml(offerStr)}</li>
            ${notes ? `<li><strong>Note:</strong> ${escapeHtml(notes)}</li>` : ""}
          </ul>
          <p><a href="${dashUrl}">Confirm or Counter this offer on your GoDesi dashboard →</a></p>`,
      }),
    ),
  ]);

  return { ok: true, offerId: offer.id, offeredMinor, currency: event.currency };
}

/** Organizer (or admin) confirms, counters, or declines a buyer's ticket price offer. */
export async function respondToTicketOfferAction(formData: FormData) {
  const user = await requireUser();
  const offerId = String(formData.get("offerId") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim().toUpperCase();
  const organizerNote = String(formData.get("organizerNote") ?? "").trim().slice(0, 500) || null;
  if (!offerId || !["CONFIRMED", "COUNTERED", "DECLINED"].includes(decision)) return;

  const offer = await db.eventTicketOffer.findUnique({
    where: { id: offerId },
    include: { event: { select: { title: true, slug: true, organizerId: true, organizer: { select: { email: true } } } } },
  });
  if (!offer) return;
  if (user.role !== "ADMIN" && offer.event.organizerId !== user.id) return;

  let counterMinor: number | null = null;
  if (decision === "COUNTERED") {
    const rawCounter = Number(String(formData.get("counterAmount") ?? "").replace(/[$,\s]/g, ""));
    if (!Number.isFinite(rawCounter) || rawCounter < 1) return;
    counterMinor = toMinor(rawCounter);
  }

  const updated = await db.eventTicketOffer.update({
    where: { id: offer.id },
    data: {
      status: decision as "CONFIRMED" | "COUNTERED" | "DECLINED",
      counterMinor,
      organizerNote,
      respondedAt: new Date(),
    },
  });

  const offerStr = formatMinor(updated.offeredMinor, updated.currency);
  const counterStr = counterMinor ? formatMinor(counterMinor, updated.currency) : "";
  const subject =
    decision === "CONFIRMED"
      ? `Your offer of ${offerStr} is confirmed — ${offer.event.title}`
      : decision === "COUNTERED"
        ? `Counter-offer: ${counterStr} for ${offer.event.title}`
        : `Update on your ticket offer for ${offer.event.title}`;
  const body =
    decision === "CONFIRMED"
      ? `<p>Hi ${escapeHtml(updated.name)},</p>
         <p>Great news! The event organizer confirmed your offer of <strong>${escapeHtml(offerStr)}</strong> for <strong>${escapeHtml(offer.event.title)}</strong> (${escapeHtml(updated.itemsSummary)}).</p>
         ${organizerNote ? `<p><strong>Organizer note:</strong> ${escapeHtml(organizerNote)}</p>` : ""}
         <p>Reply to this email so the organizer can arrange payment and issue your tickets.</p>`
      : decision === "COUNTERED"
        ? `<p>Hi ${escapeHtml(updated.name)},</p>
           <p>The event organizer countered your offer of ${escapeHtml(offerStr)} for <strong>${escapeHtml(offer.event.title)}</strong> (${escapeHtml(updated.itemsSummary)}) with <strong>${escapeHtml(counterStr)}</strong>.</p>
           ${organizerNote ? `<p><strong>Organizer note:</strong> ${escapeHtml(organizerNote)}</p>` : ""}
           <p>Reply to this email if you would like to accept the counter-offer.</p>`
        : `<p>Hi ${escapeHtml(updated.name)},</p>
           <p>The event organizer was unable to accept your offer of ${escapeHtml(offerStr)} for <strong>${escapeHtml(offer.event.title)}</strong> at this time.</p>
           ${organizerNote ? `<p><strong>Organizer note:</strong> ${escapeHtml(organizerNote)}</p>` : ""}
           <p>You can still book directly on <a href="${siteUrl()}/events/${offer.event.slug}">the event page</a>.</p>`;

  await sendEmail({
    to: updated.email,
    replyTo: offer.event.organizer.email,
    subject,
    html: body,
  });

  revalidatePath("/dashboard/tickets");
}
