"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { pingIndexNowInBackground } from "@/lib/indexNow";
import { invalidateDirectory } from "@/lib/cache";
import { z } from "zod";
import type {
  BannerSlot,
  ListingStatus,
  NewsStatus,
  Plan,
} from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole, requirePermission, requireUser } from "@/lib/auth";
import { type ActionState, fieldError } from "@/lib/actions";
import { AD_PLACEMENTS } from "@/lib/ads";
import { nextPosition } from "@/lib/banners";
import { isSupportedVideoUrl } from "@/lib/video";
import { awardPoints } from "@/lib/rewardsQueries";
import { levelFor } from "@/lib/journalists";
import { formatEventDate } from "@/lib/events";
import { readSpeakers } from "@/lib/eventSpeakers";
import {
  cleanEventCategories,
  cleanEventLanguages,
  eventTypeFromGenres,
} from "@/lib/eventCategories";
import { DEFAULT_EVENT_ZONE, instantFrom, isEventZone } from "@/lib/time";
import { sentenceCase, titleCase } from "@/lib/titlecase";
import {
  SHARE_KINDS,
  autoShare,
  autoShareInBackground,
  payloadForSubject,
} from "@/lib/autoShare";
import { isOriginalReport, newsPath } from "@/lib/newsLinks";
import { memberStory } from "@/lib/news";
import { isAlbumLink } from "@/lib/photoAlbum";
import { rememberVenue } from "@/lib/venues";
import { escapeHtml, sendEmail, shell } from "@/lib/email";
import { SITE } from "@/lib/site";

export async function setListingStatusAction(formData: FormData) {
  await requirePermission("listings");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ListingStatus;
  if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
    throw new Error("Invalid status");
  }
  const business = await db.business.update({
    where: { id },
    data: { status },
    include: {
      media: { where: { type: "IMAGE" }, take: 1, select: { url: true } },
    },
  });
  if (status === "APPROVED") {
    autoShareInBackground({
      kind: "business",
      id: business.id,
      title: `🏪 ${business.name}`,
      body: [business.category, business.city, business.description]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 400),
      path: `/business/${business.slug}`,
      imageUrl: business.logoUrl ?? business.media[0]?.url ?? null,
      tags: [business.city, "desibusiness"],
    });
  }
  revalidatePath("/admin");
  revalidatePath(`/business/${business.slug}`);
  if (status === "APPROVED") pingIndexNowInBackground(`/business/${business.slug}`);
  invalidateDirectory();
}

/** Verified badge — staff set it only after checking ID and licence documents. */
export async function toggleVerifiedProviderAction(formData: FormData) {
  await requirePermission("listings");
  const id = String(formData.get("id") ?? "");
  const business = await db.business.findUnique({ where: { id } });
  if (!business) throw new Error("Business not found");
  await db.business.update({
    where: { id },
    data: { verifiedProvider: !business.verifiedProvider },
  });
  revalidatePath("/admin");
  revalidatePath(`/business/${business.slug}`);
  invalidateDirectory();
}

/** Permanently deletes a business listing and redirects back to admin listings. */
export async function deleteBusinessAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "Missing business ID." };

  const extraEmailRaw = String(formData.get("notifyEmail") ?? "").trim();
  if (extraEmailRaw && !z.string().email().safeParse(extraEmailRaw).success) {
    return { error: "Enter a valid confirmation email address." };
  }

  const business = await db.business.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      name: true,
      publicEmail: true,
      owner: { select: { email: true } },
    },
  });
  if (!business) return { error: "Business not found." };

  const [
    openBookings,
    unredeemedPrizes,
    sponsorships,
    pageView,
    profileViewEvents,
  ] = await Promise.all([
    db.booking.count({
      where: {
        businessId: business.id,
        status: "PENDING",
      },
    }),
    db.scratchCard.count({
      where: {
        gift: { businessId: business.id },
        redeemedAt: null,
      },
    }),
    db.eventSponsor.findMany({
      where: { businessId: business.id, couponId: { not: null } },
      select: { couponId: true },
    }),
    db.pageViewCount.findUnique({
      where: { path: `/business/${business.slug}` },
      select: { views: true },
    }),
    db.analyticsEvent.count({
      where: { businessId: business.id, type: "PROFILE_VIEW" },
    }),
  ]);

  if (openBookings > 0) {
    return {
      error:
        "Cannot delete this business while it has pending bookings awaiting a response or refund.",
    };
  }
  if (unredeemedPrizes > 0) {
    return {
      error:
        "Cannot delete this business while members still hold unredeemed scratch-card prizes.",
    };
  }

  const couponIds = sponsorships
    .map((s) => s.couponId)
    .filter((cid): cid is string => Boolean(cid));

  await db.$transaction(async (tx) => {
    if (couponIds.length > 0) {
      await tx.coupon.updateMany({
        where: { id: { in: couponIds } },
        data: { active: false },
      });
    }
    await tx.pageViewCount.deleteMany({
      where: { path: `/business/${business.slug}` },
    });
    await tx.business.delete({ where: { id: business.id } });
  });

  const recipients: string[] = [];
  const seen = new Set<string>();
  for (const raw of [business.owner?.email, business.publicEmail, extraEmailRaw]) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    if (!z.string().email().safeParse(trimmed).success) continue;
    seen.add(key);
    recipients.push(trimmed);
  }
  if (recipients.length > 0) {
    const safeName = escapeHtml(business.name);
    const safeSlug = escapeHtml(business.slug);
    const totalViews = Math.max(pageView?.views ?? 0, profileViewEvents);
    const viewsLine =
      totalViews > 0
        ? `Your GoDesi page had already received <strong>${totalViews.toLocaleString("en-US")} ${totalViews === 1 ? "view" : "views"}</strong> from visitors looking for businesses like yours — removing it means giving up that free ongoing traffic and potential customers.`
        : `Keeping a listing on GoDesi.com gives your business free ongoing visibility and local customer traffic at zero cost.`;
    const subject = `Your listing "${business.name}" has been removed from GoDesi.com`;
    const html = shell(
      "Business listing removed",
      `<p style="margin:0 0 12px;line-height:1.5">This is to confirm that <strong>${safeName}</strong> has been permanently removed from GoDesi.com as requested.</p>
       <p style="margin:0 0 12px;line-height:1.5">${viewsLine}</p>
       <p style="margin:0 0 12px;line-height:1.5">Listing on GoDesi.com is completely free, which is why we always recommend keeping your listing active so local customers can keep finding you.</p>
       <ul style="margin:0 0 12px;padding-left:20px;line-height:1.6;color:#334155">
         <li><strong>Old URL &amp; QR code released:</strong> hard-deleting your business frees up its old GoDesi URL and QR code slug (<code>/business/${safeSlug}</code>), so another business could theoretically claim it later.</li>
         <li><strong>Permanent for life:</strong> once removed from GoDesi.com, a business cannot be re-added for life.</li>
       </ul>
       <p style="margin:0;line-height:1.5;color:#475569">If you have any questions about this removal, simply reply to this email.</p>`,
    );
    await Promise.allSettled(
      recipients.map((to) =>
        sendEmail({
          to,
          subject,
          html,
          replyTo: SITE.alertsEmail,
        }),
      ),
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/listings");
  revalidatePath(`/business/${business.slug}`);
  invalidateDirectory();
  redirect("/admin/listings");
}

/**
 * The news desk confirms a reporter's mobile number (a WhatsApp message to the
 * number on file) or an ID check before a press card can be issued.
 */
export async function verifyJournalistAction(formData: FormData) {
  await requirePermission("news");
  const id = String(formData.get("id") ?? "");
  const field = String(formData.get("field") ?? "");
  if (field !== "phone" && field !== "kyc") return;

  const member = await db.user.findUnique({
    where: { id },
    select: { phoneVerifiedAt: true, kycVerifiedAt: true },
  });
  if (!member) return;

  const now = new Date();
  await db.user.update({
    where: { id },
    data:
      field === "phone"
        ? { phoneVerifiedAt: member.phoneVerifiedAt ? null : now }
        : { kycVerifiedAt: member.kycVerifiedAt ? null : now },
  });

  revalidatePath("/admin");
  revalidatePath("/journalists");
}

/** Pulls a press card back, e.g. after repeated fake reports. */
export async function revokePressCardAction(formData: FormData) {
  await requirePermission("news");
  const id = String(formData.get("id") ?? "");
  await db.user.update({
    where: { id },
    data: { pressCardIssuedAt: null, pressCardExpiresAt: null },
  });
  revalidatePath("/admin");
  revalidatePath("/journalists");
}

/** Switches auto-sharing on or off for one content type. */
export async function setAutoShareAction(formData: FormData) {
  await requireRole("ADMIN");
  const key = String(formData.get("key") ?? "");
  if (!SHARE_KINDS.some((kind) => kind.key === key)) return;
  const enabled = String(formData.get("enabled") ?? "") === "on";

  await db.autoShareSetting.upsert({
    where: { key },
    create: { key, enabled },
    update: { enabled },
  });
  revalidatePath("/admin");
}

/** Retries one broadcast after fixing a token or an image. */
export async function retryShareAction(formData: FormData) {
  await requireRole("ADMIN");
  const subject = String(formData.get("subject") ?? "");
  const payload = await payloadForSubject(subject);
  if (!payload) return;
  await autoShare(payload, true);
  revalidatePath("/admin");
}

export async function setUserPlanAction(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const plan = String(formData.get("plan") ?? "") as Plan;
  if (!["FREE", "PRO", "PREMIUM"].includes(plan))
    throw new Error("Invalid plan");

  await db.user.update({
    where: { id },
    data: {
      plan,
      planExpiresAt:
        plan === "FREE"
          ? null
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
  await db.business.updateMany({
    where: { ownerId: id },
    data: { featured: plan !== "FREE" },
  });
  revalidatePath("/admin");
}

const bannerSchema = z.object({
  slot: z.enum(Object.keys(AD_PLACEMENTS) as [BannerSlot, ...BannerSlot[]]),
  /** Blank means "the next free slot", so several creatives can share a rotation. */
  position: z.coerce.number().int().min(1).optional(),
  advertiserEmail: z.string().trim().email("Enter a valid email").optional(),
  title: z
    .string()
    .trim()
    .min(2, "Banner title is required")
    // The title is a label in the admin table and the image alt text, not ad copy.
    .max(120, "Keep the banner title under 120 characters"),
  /** Blank only for the text-only top strip, which never shows an image. */
  imageUrl: z.string().trim().url("Enter a valid image URL").or(z.literal("")),
  linkUrl: z.string().trim().url("Enter a valid destination URL"),
  impressionCap: z.coerce.number().int().min(1).optional(),
  endsAt: z.coerce.date().optional(),
});

const TEXT_ONLY_CREATIVE =
  "https://placehold.co/1200x40/6366f1/ffffff?text=Top+strip";

export async function saveBannerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireRole("ADMIN");
    const parsed = bannerSchema.safeParse({
      slot: formData.get("slot"),
      position: formData.get("position") || undefined,
      advertiserEmail: formData.get("advertiserEmail") || undefined,
      title: formData.get("title"),
      imageUrl: formData.get("imageUrl") ?? "",
      linkUrl: formData.get("linkUrl"),
      impressionCap: formData.get("impressionCap") || undefined,
      endsAt: formData.get("endsAt") || undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    if (!parsed.data.imageUrl) {
      if (parsed.data.slot !== "SKIN") return { error: "Upload a banner image" };
      parsed.data.imageUrl = TEXT_ONLY_CREATIVE;
    }

    const {
      slot,
      position: requested,
      advertiserEmail,
      impressionCap,
      endsAt,
      ...rest
    } = parsed.data;

    let advertiserId: string | null = null;
    if (advertiserEmail) {
      const advertiser = await db.user.findUnique({
        where: { email: advertiserEmail.toLowerCase() },
        select: { id: true },
      });
      if (!advertiser) {
        return {
          error: `No member found with the email ${advertiserEmail}. Leave it blank to run the banner without an advertiser.`,
        };
      }
      advertiserId = advertiser.id;
    }

    // A position only orders the rotation, so there is always another one free.
    const position = requested ?? (await nextPosition(slot));

    const schedule = {
      impressionCap: impressionCap ?? null,
      endsAt: endsAt ?? null,
      startsAt: new Date(),
    };
    await db.banner.upsert({
      where: { slot_position: { slot, position } },
      create: {
        slot,
        position,
        advertiserId,
        ...rest,
        ...schedule,
        status: "ACTIVE",
      },
      update: {
        ...(advertiserId ? { advertiserId } : {}),
        ...rest,
        ...schedule,
        active: true,
        status: "ACTIVE",
      },
    });

    revalidatePath("/admin");
    revalidatePath("/");
    return {
      success: `Banner saved in ${slot} position ${position} — it rotates with the others in that placement.`,
    };
  } catch (error) {
    return fieldError(error);
  }
}

export async function toggleBannerAction(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const banner = await db.banner.findUnique({ where: { id } });
  if (!banner) throw new Error("Banner not found");
  await db.banner.update({ where: { id }, data: { active: !banner.active } });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteBannerAction(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  // Orders keep their history, so detach them before the banner disappears.
  await db.adOrder.updateMany({
    where: { bannerId: id },
    data: { bannerId: null },
  });
  await db.banner.deleteMany({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/", "layout");
}

/** Fixes a wrong creative in place, including banners with no slot number. */
export async function updateBannerCreativeAction(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  const data: { imageUrl?: string; linkUrl?: string } = {};
  if (/^https?:\/\//i.test(imageUrl)) data.imageUrl = imageUrl;
  if (/^https?:\/\//i.test(linkUrl)) data.linkUrl = linkUrl;
  if (Object.keys(data).length) {
    await db.banner.update({ where: { id }, data });
  }
  revalidatePath("/admin");
  revalidatePath("/", "layout");
}

/** Approves a paid ad: assigns it a free slot number and switches it live. */
export async function approveBannerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireRole("ADMIN");
    const id = String(formData.get("id") ?? "");
    const requested = Number(formData.get("position") ?? 0);

    const banner = await db.banner.findUnique({ where: { id } });
    if (!banner) return { error: "Banner not found." };

    const asked =
      Number.isInteger(requested) && requested > 0 ? requested : null;
    // Positions are unbounded ordering numbers, so a placement never sells out:
    // an asked-for number that is in use simply moves to the next free one.
    const occupant = asked
      ? await db.banner.findUnique({
          where: { slot_position: { slot: banner.slot, position: asked } },
        })
      : null;
    const position =
      asked && (!occupant || occupant.id === banner.id)
        ? asked
        : await nextPosition(banner.slot, banner.id);

    await db.banner.update({
      where: { id: banner.id },
      data: { position, status: "ACTIVE", active: true },
    });

    revalidatePath("/admin");
    revalidatePath("/");
    return { success: `Ad approved in ${banner.slot} slot ${position}.` };
  } catch (error) {
    return fieldError(error);
  }
}

export async function rejectBannerAction(formData: FormData) {
  await requireRole("ADMIN");
  await db.banner.update({
    where: { id: String(formData.get("id") ?? "") },
    data: { status: "REJECTED", active: false, position: null },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

/** Free wall-of-fame bricks go live only after the desk approves them. */
export async function approveWallBlockAction(formData: FormData) {
  await requireRole("ADMIN");
  await db.wallBlock.update({
    where: { id: String(formData.get("id") ?? "") },
    data: { status: "ACTIVE" },
  });
  revalidateTag("wall-blocks");
  revalidatePath("/admin");
}

export async function rejectWallBlockAction(formData: FormData) {
  await requireRole("ADMIN");
  await db.wallBlock.update({
    where: { id: String(formData.get("id") ?? "") },
    data: { status: "REJECTED" },
  });
  revalidateTag("wall-blocks");
  revalidatePath("/admin");
}

/** Bulk: the desk ticks the rows it checked, then approves/rejects in one go. */
export async function approveWallBlocksAction(ids: string[]) {
  await requireRole("ADMIN");
  const clean = ids.filter((id) => typeof id === "string" && id.length > 0);
  if (!clean.length) return;
  await db.wallBlock.updateMany({
    where: { id: { in: clean }, status: "PENDING" },
    data: { status: "ACTIVE" },
  });
  revalidateTag("wall-blocks");
  revalidatePath("/admin");
}

export async function rejectWallBlocksAction(ids: string[]) {
  await requireRole("ADMIN");
  const clean = ids.filter((id) => typeof id === "string" && id.length > 0);
  if (!clean.length) return;
  await db.wallBlock.updateMany({
    where: { id: { in: clean }, status: "PENDING" },
    data: { status: "REJECTED" },
  });
  revalidateTag("wall-blocks");
  revalidatePath("/admin");
}

/**
 * Lets the desk fix a headline or re-paste a story with its paragraphs. The
 * body is stored as text and rendered as text, so markup never runs.
 */
export async function editNewsAction(formData: FormData) {
  await requirePermission("news");
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const summary = String(formData.get("summary") ?? "");
  if (!id || title.length < 8) throw new Error("Give the report a headline");
  if (memberStory(summary).length < 30) throw new Error("The story is empty");

  const album = String(formData.get("albumUrl") ?? "").trim();
  if (album && !isAlbumLink(album))
    throw new Error("Paste a Google Photos album link");

  const item = await db.newsItem.update({
    where: { id },
    data: { title, summary: memberStory(summary), albumUrl: album || null },
  });
  if (item.submittedById) {
    await db.newsItem.update({
      where: { id },
      data: { link: newsPath(item) },
    });
  }

  revalidatePath("/admin/news");
  revalidatePath("/news");
  revalidatePath(newsPath(item));
  if (item.status === "PUBLISHED" && isOriginalReport(item))
    pingIndexNowInBackground(newsPath(item));
}

export async function setNewsStatusAction(formData: FormData) {
  await requirePermission("news");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as NewsStatus;
  if (!["PENDING", "PUBLISHED", "REJECTED"].includes(status))
    throw new Error("Invalid status");
  const item = await db.newsItem.update({ where: { id }, data: { status } });

  if (status === "PUBLISHED" && item.submittedById) {
    await awardPoints({
      userId: item.submittedById,
      reason: "NEWS_PUBLISHED",
      note: item.title,
      key: item.id,
    }).catch(() => null);
    await creditJournalistLevel(item.submittedById).catch(() => null);
  }
  if (status === "PUBLISHED") {
    autoShareInBackground({
      kind: "news",
      id: item.id,
      title: item.title,
      body: item.summary,
      path: newsPath(item),
      imageUrl: item.imageUrl,
      tags: [item.city ?? "", item.category ?? "news"].filter(Boolean),
    });
  }
  revalidatePath("/admin");
  revalidatePath("/news");
  // Only our own reporting is indexable; syndicated items stay noindex.
  if (status === "PUBLISHED" && isOriginalReport(item))
    pingIndexNowInBackground(newsPath(item));
}

/** Pays a bonus the first time a contributor reaches each star level. */
async function creditJournalistLevel(userId: string) {
  const approved = await db.newsItem.count({
    where: { submittedById: userId, status: "PUBLISHED" },
  });
  const level = levelFor(approved);
  if (!level) return;
  await awardPoints({
    userId,
    reason: "JOURNALIST_LEVEL",
    note: `${level.stars} ${level.title} — ${approved} approved stories`,
    key: `level-${level.level}`,
  });
}

export async function deleteNewsAction(formData: FormData) {
  await requirePermission("news");
  await db.newsItem.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/admin");
  revalidatePath("/news");
}

export async function saveNewsFeedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireRole("ADMIN");
    const name = String(formData.get("name") ?? "").trim();
    const url = String(formData.get("url") ?? "").trim();
    if (name.length < 2) return { error: "Feed name is required." };
    if (!z.string().url().safeParse(url).success)
      return { error: "Enter a valid feed URL." };

    await db.newsFeed.upsert({
      where: { url },
      create: { name, url },
      update: { name, active: true },
    });
    revalidatePath("/admin");
    return { success: "Feed saved. It will be picked up on the next run." };
  } catch (error) {
    return fieldError(error);
  }
}

export async function deleteNewsFeedAction(formData: FormData) {
  await requireRole("ADMIN");
  await db.newsFeed.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/admin");
}

export async function setEventStatusAction(formData: FormData) {
  await requirePermission("events");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ListingStatus;
  if (!["PENDING", "APPROVED", "REJECTED"].includes(status))
    throw new Error("Invalid status");
  const event = await db.event.update({ where: { id }, data: { status } });
  if (status === "APPROVED") {
    autoShareInBackground({
      kind: "event",
      id: event.id,
      title: `🎟️ ${event.title}`,
      body: `${formatEventDate(event.startsAt, event.timeZone)} · ${event.venue}, ${event.city}`,
      path: `/events/${event.slug}`,
      imageUrl: event.imageUrl,
      tags: [event.city, "desievents"],
    });
  }
  revalidatePath("/admin");
  revalidatePath("/events");
  revalidatePath(`/events/${event.slug}`);
  if (status === "APPROVED") pingIndexNowInBackground(`/events/${event.slug}`);
}

const partnerKitSchema = z.object({
  standeePdfUrl: z.string().trim().url().optional().or(z.literal("")),
  printerUrl: z.string().trim().url().optional().or(z.literal("")),
  banner160Url: z.string().trim().url().optional().or(z.literal("")),
  banner728Url: z.string().trim().url().optional().or(z.literal("")),
  note: z.string().trim().max(400).optional(),
});

/** The standee and banner artwork organisers download from /events/partner. */
export async function savePartnerKitAction(formData: FormData) {
  await requirePermission("events");
  const parsed = partnerKitSchema.parse({
    standeePdfUrl: formData.get("standeePdfUrl") ?? "",
    printerUrl: formData.get("printerUrl") ?? "",
    banner160Url: formData.get("banner160Url") ?? "",
    banner728Url: formData.get("banner728Url") ?? "",
    note: formData.get("note") ?? "",
  });
  const data = {
    standeePdfUrl: parsed.standeePdfUrl || null,
    printerUrl: parsed.printerUrl || null,
    banner160Url: parsed.banner160Url || null,
    banner728Url: parsed.banner728Url || null,
    note: parsed.note || null,
  };
  await db.partnerKit.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
  revalidatePath("/events/partner");
  revalidatePath("/admin/events");
}

/** Pin or unpin an event from the featured strip, from the events desk. */
export async function toggleEventFeaturedAction(formData: FormData) {
  await requirePermission("events");
  const id = String(formData.get("id") ?? "");
  const featured = formData.get("featured") === "1";
  const event = await db.event.update({
    where: { id },
    data: { featured },
  });
  revalidatePath("/admin/events");
  revalidatePath("/events");
  revalidatePath(`/events/${event.slug}`);
}

const adminEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(5, "Give the event a clear title"),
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
  venueUrl: z
    .string()
    .trim()
    .url("Enter a full venue URL starting with https://")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  city: z.string().trim().min(2, "City is required"),
  frequency: z.enum(["ONE_TIME", "RECURRING"]).default("ONE_TIME"),
  recurrence: z.string().trim().max(120).optional(),
  categorySlug: z.string().trim().optional(),
  subcategorySlug: z.string().trim().optional(),
  eventType: z.string().trim().max(60).optional(),
  mode: z.enum(["OFFLINE", "ONLINE", "HYBRID"]).default("OFFLINE"),
  onlineUrl: z
    .string()
    .trim()
    .url("Enter a full join link starting with https://")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  websiteUrl: z
    .string()
    .trim()
    .url("Enter a full website URL starting with https://")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  price: z.coerce.number().int().min(0, "Price cannot be negative"),
  currency: z.enum(["INR", "USD"]),
  seatsTotal: z.coerce.number().int().min(1, "At least 1 seat is required"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (value) => !value || value.startsWith("/") || /^https?:\/\//i.test(value),
      "Enter a valid image URL",
    )
    .optional()
    .or(z.literal("").transform(() => undefined)),
  videoUrl: z
    .string()
    .trim()
    .url("Enter a valid video URL")
    .optional()
    .or(z.literal("").transform(() => undefined))
    .refine(
      (value) => !value || isSupportedVideoUrl(value),
      "Paste a YouTube or Vimeo video link",
    ),
  liveUrl: z
    .string()
    .trim()
    .url("Enter the full live stream link starting with https://")
    .optional()
    .or(z.literal("").transform(() => undefined))
    .refine(
      (value) => !value || isSupportedVideoUrl(value),
      "Paste the YouTube Live link (youtube.com/live/… or youtu.be/…)",
    ),
  albumUrl: z
    .string()
    .trim()
    .url("Enter a valid Google Photos album link")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  featured: z.coerce.boolean().default(false),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  timeZone: z.string().trim().max(60).optional(),
});

/** Full admin edit of any event — dates, pricing, seats, artwork and status. */
export async function adminUpdateEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return saveEventEdits(formData, true);
}

/** The organiser's edit of their own event; featured and status stay as staff set them. */
export async function organiserUpdateEventAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return saveEventEdits(formData, false);
}

async function saveEventEdits(
  formData: FormData,
  staff: boolean,
): Promise<ActionState> {
  try {
    const user = staff ? await requirePermission("events") : await requireUser();
    const parsed = adminEventSchema.safeParse({
      id: formData.get("id"),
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
      city: formData.get("city"),
      frequency: formData.get("frequency") || "ONE_TIME",
      recurrence: formData.get("recurrence") ?? undefined,
      categorySlug: formData.get("categorySlug") ?? undefined,
      subcategorySlug: formData.get("subcategorySlug") ?? undefined,
      eventType: formData.get("eventType") ?? undefined,
      mode: formData.get("mode") || "OFFLINE",
      onlineUrl: formData.get("onlineUrl") ?? undefined,
      websiteUrl: formData.get("websiteUrl") ?? undefined,
      price: formData.get("price") || 0,
      currency: formData.get("currency") || "INR",
      seatsTotal: formData.get("seatsTotal") || 1,
      imageUrl: formData.get("imageUrl"),
      videoUrl: formData.get("videoUrl"),
      liveUrl: formData.get("liveUrl"),
      albumUrl: formData.get("albumUrl"),
      featured: staff && formData.get("featured") === "on",
      status: staff ? formData.get("status") : "PENDING",
      timeZone: formData.get("timeZone") ?? undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const primaryCategory =
      parsed.data.subcategorySlug || parsed.data.categorySlug || null;
    const genres = cleanEventCategories(
      formData.getAll("genres").map((value) => String(value)),
    );
    const languages = cleanEventLanguages(
      formData.getAll("languages").map((value) => String(value)),
    );

    // The times typed are the event's own local times, in its own zone.
    const zone =
      parsed.data.timeZone && isEventZone(parsed.data.timeZone)
        ? parsed.data.timeZone
        : DEFAULT_EVENT_ZONE;

    const startsAt = instantFrom(parsed.data.date, parsed.data.time, zone);
    if (!startsAt) return { error: "Enter a valid date and time." };

    // An end time on its own ends the same day; an end date on its own reuses
    // the start time, which is what a multi-day festival means by "to the 3rd".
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

    const existing = await db.event.findUnique({
      where: { id: parsed.data.id },
      select: {
        organizerId: true,
        featured: true,
        status: true,
        seatsBooked: true,
        categorySlug: true,
        categorySlugs: true,
        venue: true,
        city: true,
        address: true,
        mapsUrl: true,
        state: true,
        country: true,
        speakers: { select: { eliteEntryId: true, businessId: true } },
      },
    });
    if (!existing) return { error: "Event not found." };
    if (!staff && existing.organizerId !== user.id) {
      return { error: "Only the organiser can edit this event." };
    }
    if (parsed.data.seatsTotal < existing.seatsBooked) {
      return {
        error: `${existing.seatsBooked} seats are already booked — seats cannot go below that.`,
      };
    }

    const online = parsed.data.mode === "ONLINE";
    const venueName = titleCase(parsed.data.venue);
    const venueCity = titleCase(parsed.data.city);
    // Same venue as before: its address on the event still applies (and is
    // taught to the venue record). A different venue takes its own details.
    const sameVenue =
      existing.venue.toLowerCase() === venueName.toLowerCase() &&
      existing.city.toLowerCase() === venueCity.toLowerCase();
    const kept = sameVenue && !online ? existing : null;
    const venueRef = online
      ? null
      : await rememberVenue({
          name: venueName,
          city: venueCity,
          state: kept?.state,
          country: kept?.country,
          address: kept?.address,
          mapsUrl: kept?.mapsUrl,
          website: parsed.data.venueUrl ?? null,
          hall: parsed.data.hallName || null,
        });

    const speakers =
      formData.get("speakersEdited") === "1"
        ? await readSpeakers(
            formData,
            new Set(
              existing.speakers.flatMap((speaker) =>
                speaker.eliteEntryId ? [speaker.eliteEntryId] : [],
              ),
            ),
            new Set(
              existing.speakers.flatMap((speaker) =>
                speaker.businessId ? [speaker.businessId] : [],
              ),
            ),
          )
        : null;

    const event = await db.event.update({
      where: { id: parsed.data.id },
      data: {
        ...(speakers
          ? {
              speakers: {
                deleteMany: {},
                create: speakers.map((speaker, index) => ({
                  ...speaker,
                  sortOrder: index,
                })),
              },
            }
          : {}),
        title: titleCase(parsed.data.title),
        description: sentenceCase(parsed.data.description),
        startsAt,
        endsAt,
        timeZone: zone,
        venue: venueRef?.name ?? venueName,
        venueRefId: venueRef?.id ?? null,
        hallName: online ? null : parsed.data.hallName || null,
        hallCapacity: online ? null : parsed.data.hallCapacity ?? null,
        venueUrl: online ? null : parsed.data.venueUrl ?? null,
        // Location follows the venue on record, so a venue change never
        // leaves the previous hall's address or map on the event.
        address: venueRef?.address ?? kept?.address ?? null,
        mapsUrl: venueRef?.mapsUrl ?? kept?.mapsUrl ?? null,
        state: venueRef?.state ?? kept?.state ?? null,
        country: venueRef?.country ?? kept?.country ?? null,
        city: venueCity,
        frequency: parsed.data.frequency,
        recurrence:
          parsed.data.frequency === "RECURRING"
            ? parsed.data.recurrence || null
            : null,
        eventType:
          parsed.data.eventType || eventTypeFromGenres(genres) || null,
        mode: parsed.data.mode,
        // An in-person event keeps no join link, so it cannot leak later.
        onlineUrl:
          parsed.data.mode === "OFFLINE" ? null : parsed.data.onlineUrl ?? null,
        genres,
        languages,
        websiteUrl: parsed.data.websiteUrl ?? null,
        imageUrl: parsed.data.imageUrl ?? null,
        videoUrl: parsed.data.videoUrl ?? null,
        liveUrl: parsed.data.liveUrl ?? null,
        liveTicketOnly:
          Boolean(parsed.data.liveUrl) &&
          formData.get("liveTicketOnly") === "on",
        askReferredBy: formData.get("askReferredBy") === "on",
        albumUrl: parsed.data.albumUrl ?? null,
        featured: staff ? parsed.data.featured : existing.featured,
        price: parsed.data.price,
        currency: parsed.data.currency,
        seatsTotal: parsed.data.seatsTotal,
        status: staff ? parsed.data.status : existing.status,
        categorySlug: primaryCategory,
        // The old primary category must not linger in the extra lists.
        categorySlugs: Array.from(
          new Set(
            [
              primaryCategory,
              ...existing.categorySlugs.filter(
                (slug) => slug !== existing.categorySlug,
              ),
            ].filter((slug): slug is string => Boolean(slug)),
          ),
        ),
      },
    });

    revalidatePath("/admin");
    revalidatePath("/events");
    revalidatePath(`/events/${event.slug}`);
    return { success: "Event updated." };
  } catch (error) {
    return fieldError(error);
  }
}

/**
 * Approve, reject or hold a member-posted listing (property, room or item).
 * `setListingStatusAction` above moderates directory businesses — a different
 * table entirely, despite the shared word "listing".
 */
export async function setClassifiedStatusAction(formData: FormData) {
  await requirePermission("listings");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ListingStatus;
  if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
    throw new Error("Invalid status");
  }
  const listing = await db.listing.update({ where: { id }, data: { status } });

  revalidatePath("/admin/properties");
  revalidatePath("/admin/content");
  revalidatePath("/real-estate");
  revalidatePath("/rooms");
  revalidatePath("/marketplace");
  revalidatePath(`/listings/${listing.slug}`);
}

/** Puts a member listing in (or out of) the paid featured slots. */
export async function toggleClassifiedFeaturedAction(formData: FormData) {
  await requirePermission("listings");
  const id = String(formData.get("id") ?? "");
  const listing = await db.listing.findUnique({ where: { id } });
  if (!listing) throw new Error("Listing not found");
  await db.listing.update({
    where: { id },
    data: { featured: !listing.featured },
  });

  revalidatePath("/admin/properties");
  revalidatePath("/real-estate");
  revalidatePath("/rooms");
  revalidatePath("/marketplace");
  revalidatePath(`/listings/${listing.slug}`);
}

export async function toggleFeaturedAction(formData: FormData) {
  await requireRole("ADMIN");
  const id = String(formData.get("id") ?? "");
  const business = await db.business.findUnique({ where: { id } });
  if (!business) throw new Error("Business not found");
  await db.business.update({
    where: { id },
    data: { featured: !business.featured },
  });
  revalidatePath("/admin");
  revalidatePath(`/business/${business.slug}`);
}
