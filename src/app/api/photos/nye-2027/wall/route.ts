import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const NYE_2027_EVENT_SLUG = "new-year-eves-party-2027-edison";

function extractYoutubeId(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(
    /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/i,
  );
  return match ? match[1] : null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to post." }, { status: 401 });
  }

  let body: {
    type?: string;
    message?: string;
    rating?: number;
    youtubeUrl?: string;
    caption?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const event = await db.event.findUnique({
    where: { slug: NYE_2027_EVENT_SLUG },
    select: { id: true },
  });
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const authorName = (user.name || "GoDesi Guest").trim().slice(0, 60);

  if (body.type === "youtube") {
    const videoId = extractYoutubeId(String(body.youtubeUrl ?? ""));
    if (!videoId) {
      return NextResponse.json(
        { error: "Please paste a valid YouTube or YouTube Shorts link." },
        { status: 400 },
      );
    }
    const caption = String(body.caption ?? "").trim().replace(/\s+/g, " ").slice(0, 140);
    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const existing = await db.eventPhotoUnlock.findFirst({
      where: {
        eventId: event.id,
        method: "YOUTUBE",
        postUrl: canonicalUrl,
      },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "This YouTube video is already on the wall!" },
        { status: 409 },
      );
    }
    const created = await db.eventPhotoUnlock.create({
      data: {
        eventId: event.id,
        method: "YOUTUBE",
        name: authorName,
        comment: caption || "NYE 2027 Party Clip",
        postUrl: canonicalUrl,
      },
      select: { id: true, name: true, comment: true, createdAt: true },
    });
    return NextResponse.json({
      video: {
        id: created.id,
        videoId,
        caption: created.comment || "NYE 2027 Party Clip",
        authorName: created.name,
        createdAt: created.createdAt.toISOString(),
      },
    });
  }

  const message = String(body.message ?? "").trim().replace(/\s+/g, " ").slice(0, 400);
  if (message.length < 3) {
    return NextResponse.json(
      { error: "Please write a short message (at least 3 characters)." },
      { status: 400 },
    );
  }
  const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5)));

  const created = await db.eventReview.create({
    data: {
      eventId: event.id,
      authorName,
      comment: message,
      rating,
      source: "SHOUTOUT",
    },
    select: {
      id: true,
      authorName: true,
      comment: true,
      rating: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    shoutout: {
      id: created.id,
      authorName: created.authorName,
      comment: created.comment,
      rating: created.rating,
      createdAt: created.createdAt.toISOString(),
    },
  });
}
