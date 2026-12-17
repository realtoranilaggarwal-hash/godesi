import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { albumPreview, albumThumb, isAlbumLink } from "@/lib/photoAlbum";
import { extractClientIp } from "@/lib/partnerPromoLock";
import {
  hashPhotoUnlockIp,
  isSafeHttpUrl,
  photoUnlockCookieName,
  signPhotoUnlockToken,
} from "@/lib/photoUnlock";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(
  request: Request,
  { params }: { params: { slug: string } },
) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const event = await db.event.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      albumUrl: true,
    },
  });

  if (!event || event.status !== "APPROVED" || !event.albumUrl || !isAlbumLink(event.albumUrl)) {
    return NextResponse.json(
      { error: "Photo album not found for this event." },
      { status: 404 },
    );
  }

  const method = String(body.method ?? "").trim().toUpperCase();
  if (method !== "REVIEW" && method !== "SHARE") {
    return NextResponse.json(
      { error: "Choose either a GoDesi review or a #GoDesi share to unlock." },
      { status: 400 },
    );
  }

  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your name (at least 2 characters)." },
      { status: 400 },
    );
  }

  const emailRaw = String(body.email ?? "").trim().toLowerCase().slice(0, 160);
  const phoneRaw = String(body.phone ?? "").trim().slice(0, 32);
  const email = emailRaw && EMAIL_RE.test(emailRaw) ? emailRaw : null;
  const phoneDigits = phoneRaw.replace(/\D/g, "");
  const phone = phoneDigits.length >= 7 ? phoneRaw : null;

  if (emailRaw && !email) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  let rating: number | null = null;
  let comment: string | null = null;
  let postUrl: string | null = null;

  if (method === "REVIEW") {
    const parsedRating = Number(body.rating);
    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json(
        { error: "Please select a star rating from 1 to 5." },
        { status: 400 },
      );
    }
    const cleanComment = String(body.comment ?? "").trim().slice(0, 1000);
    if (cleanComment.length < 10) {
      return NextResponse.json(
        { error: "Please write a short review (at least 10 characters)." },
        { status: 400 },
      );
    }
    rating = parsedRating;
    comment = cleanComment;
  } else {
    if (!email && !phone) {
      return NextResponse.json(
        { error: "Please enter your email or phone number to unlock HD downloads." },
        { status: 400 },
      );
    }
    const rawPostUrl = String(body.postUrl ?? "").trim().slice(0, 500);
    if (rawPostUrl) {
      if (!isSafeHttpUrl(rawPostUrl)) {
        return NextResponse.json(
          { error: "Post link must start with https:// or http://." },
          { status: 400 },
        );
      }
      postUrl = rawPostUrl;
    }
  }

  const ip = extractClientIp(request.headers);
  const ipHash = ip === "unknown" ? null : hashPhotoUnlockIp(ip);

  await db.$transaction(async (tx) => {
    await tx.eventPhotoUnlock.create({
      data: {
        eventId: event.id,
        method,
        name,
        email,
        phone,
        rating,
        comment,
        postUrl,
        ipHash,
      },
    });

    if (method === "REVIEW" && rating !== null && comment) {
      const parts = name.split(/\s+/).filter(Boolean);
      const publicAuthorName =
        parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || name;
      await tx.eventReview.create({
        data: {
          eventId: event.id,
          authorName: publicAuthorName,
          rating,
          comment,
          source: "GoDesi Photo Gallery",
        },
      });
    }
  });

  if (method === "REVIEW") {
    revalidatePath(`/events/${event.slug}`);
    revalidatePath(`/events/${event.slug}/reviews`);
  }

  const preview = await albumPreview(event.albumUrl);
  const hdImages = preview.images.slice(0, 24).map((img) => ({
    thumb: albumThumb(img, 500, 500, false),
    hd: albumThumb(img, 2400, 2400, false),
  }));

  const response = NextResponse.json({
    unlocked: true,
    albumUrl: event.albumUrl,
    images: hdImages,
    totalCount: preview.images.length,
  });

  response.cookies.set(photoUnlockCookieName(event.id), signPhotoUnlockToken(event.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });

  return response;
}
