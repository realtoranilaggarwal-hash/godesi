"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isClubOrganizer } from "@/lib/clubAccess";
import { rememberVenue, venuePath } from "@/lib/venues";
import { siteUrl } from "@/lib/format";
import { maybeAward24hBonus } from "@/lib/fastActionBonus";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import {
  canManageFarmaishBoard,
  FARMAISH_VISITOR_COOKIE,
  farmaishFeeCents,
  farmaishSlugBase,
  PERFORMER_TYPES,
  signFarmaishVisitorId,
  verifyFarmaishVisitorCookie,
} from "@/lib/farmaish";

function visitorKey(): string {
  const store = cookies();
  const verified = verifyFarmaishVisitorCookie(
    store.get(FARMAISH_VISITOR_COOKIE)?.value,
  );
  if (verified) {
    return verified;
  }
  const fresh = crypto.randomUUID();
  try {
    store.set(FARMAISH_VISITOR_COOKIE, signFarmaishVisitorId(fresh), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 180,
      path: "/",
    });
  } catch {
    // Fallback if called outside mutable cookie context.
  }
  return fresh;
}

function cleanText(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, max);
}

function parseTipUsd(value: FormDataEntryValue | null): number {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(500, Math.round(num));
}

const RESERVED_BOARD_SLUGS = new Set(["new", "awards"]);

async function uniqueBoardSlug(base: string): Promise<string> {
  const raw = farmaishSlugBase(base);
  const root = RESERVED_BOARD_SLUGS.has(raw) ? `${raw}-live` : raw;
  const exact = await db.farmaishBoard.findUnique({
    where: { slug: root },
    select: { id: true },
  });
  if (!exact) return root;
  for (let i = 0; i < 8; i++) {
    const candidate = `${root}-${crypto.randomBytes(2).toString("hex")}`;
    const hit = await db.farmaishBoard.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!hit) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function createFarmaishBoardAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/farmaish/new")}`);
  }

  const title = cleanText(formData.get("title"), 100);
  const performerName = cleanText(formData.get("performerName"), 80);
  const rawType = cleanText(formData.get("performerType"), 20).toUpperCase();
  const performerType = PERFORMER_TYPES.some((t) => t.value === rawType)
    ? rawType
    : "SINGER";
  const requestedVenueId = cleanText(formData.get("venueRefId"), 64) || null;
  let venue = cleanText(formData.get("venue"), 100) || null;
  let city = cleanText(formData.get("city"), 80) || null;
  const bio = cleanText(formData.get("bio"), 400) || null;
  const minTipUsd = Math.max(
    0,
    Math.min(100, Math.round(Number(formData.get("minTipUsd") ?? 0) || 0)),
  );
  const platformFeePct = Math.max(
    0,
    Math.min(
      30,
      Math.round(Number(formData.get("platformFeePct") ?? 10) || 0),
    ),
  );
  const requestedClubId = cleanText(formData.get("clubId"), 64) || null;

  if (!title || !performerName) {
    redirect("/farmaish/new?error=missing_fields");
  }

  let clubId: string | null = null;
  if (requestedClubId) {
    const allowed = await isClubOrganizer(requestedClubId, user);
    if (allowed) {
      clubId = requestedClubId;
    }
  }

  let venueRefId: string | null = null;
  let linkedVenuePath: string | null = null;
  if (requestedVenueId) {
    const foundVenue = await db.venue.findUnique({
      where: { id: requestedVenueId },
      select: { id: true, slug: true, name: true, city: true, state: true },
    });
    if (foundVenue) {
      venueRefId = foundVenue.id;
      venue = venue || foundVenue.name;
      city =
        city || [foundVenue.city, foundVenue.state].filter(Boolean).join(", ");
      linkedVenuePath = venuePath(foundVenue);
    }
  } else if (venue && city) {
    const [rawCity, rawState, rawCountry] = city
      .split(",")
      .map((s) => s.trim());
    const savedVenue = await rememberVenue({
      name: venue,
      city: rawCity || city,
      state: rawState || null,
      country: rawCountry || null,
    });
    venueRefId = savedVenue.id;
    linkedVenuePath = venuePath(savedVenue);
  }

  const slug = await uniqueBoardSlug(`${performerName}-${title}`);
  const board = await db.farmaishBoard.create({
    data: {
      slug,
      title,
      performerName,
      performerType,
      venue,
      city,
      bio,
      minTipUsd,
      platformFeePct,
      createdById: user.id,
      clubId,
      venueRefId,
    },
    select: { slug: true },
  });

  await maybeAward24hBonus(user.id, "farmaish").catch(() => undefined);
  revalidatePath("/farmaish");
  if (linkedVenuePath) {
    revalidatePath(linkedVenuePath);
    revalidatePath("/venues");
  }
  redirect(`/farmaish/${board.slug}?created=1`);
}

export async function submitFarmaishRequestAction(formData: FormData) {
  const boardId = cleanText(formData.get("boardId"), 64);
  const songTitle = cleanText(formData.get("songTitle"), 120);
  const artist = cleanText(formData.get("artist"), 80) || null;
  const requesterName = cleanText(formData.get("requesterName"), 60);
  const dedication = cleanText(formData.get("dedication"), 200) || null;
  const tipUsd = parseTipUsd(formData.get("tipUsd"));

  const board = await db.farmaishBoard.findUnique({
    where: { id: boardId },
    select: {
      id: true,
      slug: true,
      title: true,
      performerName: true,
      status: true,
      minTipUsd: true,
      platformFeePct: true,
    },
  });
  if (!board) redirect("/farmaish");

  if (board.status !== "OPEN") {
    redirect(`/farmaish/${board.slug}?error=closed`);
  }
  if (!songTitle || !requesterName) {
    redirect(`/farmaish/${board.slug}?error=missing_song`);
  }
  if (tipUsd < board.minTipUsd) {
    redirect(`/farmaish/${board.slug}?error=min_tip`);
  }
  if (tipUsd > 0 && !stripeEnabled()) {
    redirect(`/farmaish/${board.slug}?error=stripe_unavailable`);
  }

  const vKey = visitorKey();

  const request = await db.farmaishRequest.create({
    data: {
      boardId: board.id,
      songTitle,
      artist,
      requesterName,
      dedication,
      votesCount: 1,
      votes: {
        create: { voterKey: vKey },
      },
    },
    select: { id: true, songTitle: true },
  });

  if (tipUsd > 0) {
    const amountCents = tipUsd * 100;
    const platformFeeCents = farmaishFeeCents(
      amountCents,
      board.platformFeePct,
    );
    const tip = await db.farmaishTip.create({
      data: {
        boardId: board.id,
        requestId: request.id,
        tipperName: requesterName,
        amountCents,
        platformFeeCents,
        currency: "USD",
      },
      select: { id: true },
    });

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      metadata: {
        kind: "farmaish-tip",
        farmaishTipId: tip.id,
        boardId: board.id,
        requestId: request.id,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: `Farmaish Tip — "${request.songTitle}"`,
              description: `Priority song request for ${board.performerName} (${board.title})`,
            },
          },
        },
      ],
      success_url: `${siteUrl()}/farmaish/${board.slug}?tipped={CHECKOUT_SESSION_ID}#queue`,
      cancel_url: `${siteUrl()}/farmaish/${board.slug}?requested=1&tip_cancelled=1#queue`,
    });

    if (session.url) {
      redirect(session.url);
    }
  }

  revalidatePath(`/farmaish/${board.slug}`);
  redirect(`/farmaish/${board.slug}?requested=1#queue`);
}

export async function tipFarmaishRequestAction(formData: FormData) {
  const requestId = cleanText(formData.get("requestId"), 64);
  const tipperName = cleanText(formData.get("tipperName"), 60) || "A fan";
  const tipUsd = parseTipUsd(formData.get("tipUsd"));

  const req = await db.farmaishRequest.findUnique({
    where: { id: requestId },
    include: {
      board: {
        select: {
          id: true,
          slug: true,
          title: true,
          performerName: true,
          status: true,
          platformFeePct: true,
        },
      },
    },
  });
  if (!req) redirect("/farmaish");

  if (req.board.status === "ENDED" || req.status !== "QUEUED") {
    redirect(`/farmaish/${req.board.slug}?error=closed#queue`);
  }
  if (tipUsd < 1) {
    redirect(`/farmaish/${req.board.slug}?error=invalid_tip#queue`);
  }
  if (!stripeEnabled()) {
    redirect(`/farmaish/${req.board.slug}?error=stripe_unavailable#queue`);
  }

  const amountCents = tipUsd * 100;
  const platformFeeCents = farmaishFeeCents(
    amountCents,
    req.board.platformFeePct,
  );
  const tip = await db.farmaishTip.create({
    data: {
      boardId: req.board.id,
      requestId: req.id,
      tipperName,
      amountCents,
      platformFeeCents,
      currency: "USD",
    },
    select: { id: true },
  });

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    metadata: {
      kind: "farmaish-tip",
      farmaishTipId: tip.id,
      boardId: req.board.id,
      requestId: req.id,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: `Farmaish Boost — "${req.songTitle}"`,
            description: `Tip to boost song priority for ${req.board.performerName}`,
          },
        },
      },
    ],
    success_url: `${siteUrl()}/farmaish/${req.board.slug}?tipped={CHECKOUT_SESSION_ID}#queue`,
    cancel_url: `${siteUrl()}/farmaish/${req.board.slug}?tip_cancelled=1#queue`,
  });

  if (!session.url) {
    redirect(`/farmaish/${req.board.slug}?error=stripe_unavailable#queue`);
  }
  redirect(session.url);
}

export async function voteFarmaishRequestAction(formData: FormData) {
  const requestId = cleanText(formData.get("requestId"), 64);
  const req = await db.farmaishRequest.findUnique({
    where: { id: requestId },
    select: { id: true, board: { select: { slug: true, status: true } } },
  });
  if (!req) redirect("/farmaish");
  if (req.board.status === "ENDED") {
    redirect(`/farmaish/${req.board.slug}?error=closed`);
  }

  const vKey = visitorKey();
  const existing = await db.farmaishVote.findUnique({
    where: { requestId_voterKey: { requestId: req.id, voterKey: vKey } },
    select: { id: true },
  });

  if (!existing) {
    await db.$transaction([
      db.farmaishVote.create({
        data: { requestId: req.id, voterKey: vKey },
      }),
      db.farmaishRequest.update({
        where: { id: req.id },
        data: { votesCount: { increment: 1 } },
      }),
    ]);
  }

  revalidatePath(`/farmaish/${req.board.slug}`);
  redirect(`/farmaish/${req.board.slug}#queue`);
}

export async function rateFarmaishPerformerAction(formData: FormData) {
  const boardId = cleanText(formData.get("boardId"), 64);
  const raterName = cleanText(formData.get("raterName"), 60) || "Guest";
  const stars = Math.max(
    1,
    Math.min(5, Math.round(Number(formData.get("stars") ?? 5) || 5)),
  );
  const comment = cleanText(formData.get("comment"), 240) || null;

  const board = await db.farmaishBoard.findUnique({
    where: { id: boardId },
    select: { id: true, slug: true },
  });
  if (!board) redirect("/farmaish");

  const rKey = visitorKey();
  await db.farmaishRating.upsert({
    where: { boardId_raterKey: { boardId: board.id, raterKey: rKey } },
    create: {
      boardId: board.id,
      raterName,
      raterKey: rKey,
      stars,
      comment,
    },
    update: {
      raterName,
      stars,
      comment,
    },
  });

  revalidatePath(`/farmaish/${board.slug}`);
  redirect(`/farmaish/${board.slug}?rated=1#ratings`);
}

export async function updateFarmaishRequestStatusAction(formData: FormData) {
  const user = await getCurrentUser();
  const requestId = cleanText(formData.get("requestId"), 64);
  const nextStatus = cleanText(formData.get("status"), 20).toUpperCase();

  if (!["QUEUED", "SINGING", "SUNG", "SKIPPED"].includes(nextStatus)) {
    redirect("/farmaish");
  }

  const req = await db.farmaishRequest.findUnique({
    where: { id: requestId },
    include: { board: { select: { id: true, slug: true, createdById: true } } },
  });
  if (!req || !canManageFarmaishBoard(req.board, user)) {
    redirect(req ? `/farmaish/${req.board.slug}` : "/farmaish");
  }

  await db.$transaction(async (tx) => {
    if (nextStatus === "SINGING") {
      await tx.farmaishRequest.updateMany({
        where: { boardId: req.board.id, status: "SINGING" },
        data: { status: "SUNG" },
      });
    }
    await tx.farmaishRequest.update({
      where: { id: req.id },
      data: {
        status: nextStatus as "QUEUED" | "SINGING" | "SUNG" | "SKIPPED",
      },
    });
  });

  revalidatePath(`/farmaish/${req.board.slug}`);
  redirect(`/farmaish/${req.board.slug}#queue`);
}

export async function toggleFarmaishBoardStatusAction(formData: FormData) {
  const user = await getCurrentUser();
  const boardId = cleanText(formData.get("boardId"), 64);
  const nextStatus = cleanText(formData.get("status"), 20).toUpperCase();

  if (!["OPEN", "PAUSED", "ENDED"].includes(nextStatus)) {
    redirect("/farmaish");
  }

  const board = await db.farmaishBoard.findUnique({
    where: { id: boardId },
    select: { id: true, slug: true, createdById: true },
  });
  if (!board || !canManageFarmaishBoard(board, user)) {
    redirect(board ? `/farmaish/${board.slug}` : "/farmaish");
  }

  await db.farmaishBoard.update({
    where: { id: board.id },
    data: { status: nextStatus as "OPEN" | "PAUSED" | "ENDED" },
  });

  revalidatePath(`/farmaish/${board.slug}`);
  revalidatePath("/farmaish");
  redirect(`/farmaish/${board.slug}`);
}
