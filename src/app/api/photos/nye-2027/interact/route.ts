import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  getDriveFolderPhotos,
  getDrivePhotoToken,
} from "@/lib/googleDrivePhotos";
import { awardPoints } from "@/lib/rewardsQueries";
import { sendEmail } from "@/lib/email";
import {
  GODESI_MARKETING_YOUTUBE_PLAYLIST_URL,
  NYE_2027_DRIVE_FOLDER_ID,
} from "@/lib/nye2028";

const NYE_EVENT_SLUG = "new-year-eves-party-2027-edison";
const AUTO_REMOVE_THRESHOLD = 2;
const COINS_PER_VOTE = 10;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hashActor(raw: string): string {
  return createHash("sha256").update(`nye2027-actor:${raw}`).digest("hex").slice(0, 32);
}

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const action = String(body.action ?? "").trim();
  const event = await db.event.findUnique({
    where: { slug: NYE_EVENT_SLUG },
    select: { id: true, title: true },
  });
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (action === "partner_vip") {
    const rawEmail = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }
    const name = String(body.name ?? "").trim().slice(0, 120) || "GoDesi VIP";
    const phone = String(body.phone ?? "").trim().slice(0, 40) || null;
    const rawInterest = String(body.interest ?? "VIP_GUEST").trim().toUpperCase();
    const interest = ["PARTNER", "SPONSOR", "ASSOCIATE", "VIP_GUEST"].includes(rawInterest)
      ? rawInterest
      : "VIP_GUEST";

    const existing = await db.eventPhotoUnlock.findFirst({
      where: {
        eventId: event.id,
        method: "PARTNER_VIP",
        email: rawEmail,
      },
      select: { id: true },
    });

    if (!existing) {
      await db.eventPhotoUnlock.create({
        data: {
          eventId: event.id,
          method: "PARTNER_VIP",
          name,
          email: rawEmail,
          phone,
          comment: interest,
        },
      });

      const roleLabel: Record<string, string> = {
        PARTNER: "Event Partner",
        SPONSOR: "Event Sponsor",
        ASSOCIATE: "Community Associate",
        VIP_GUEST: "VIP Guest (GoDesi Pass)",
      };

      await Promise.allSettled([
        sendEmail({
          to: rawEmail,
          replyTo: "godesibiz@gmail.com",
          subject: "Welcome to GoDesi Pass VIP — Automatic At-Cost Ticket Discounts!",
          html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
            <h2 style="color:#4f46e5;">Welcome to the GoDesi Pass VIP &amp; Partner List!</h2>
            <p>Hi ${escapeHtml(name)},</p>
            <p>Thank you for joining as a <strong>${roleLabel[interest]}</strong>! You are now automatically part of our <strong>GoDesi Pass</strong> list and will receive:</p>
            <ul>
              <li><strong>Automatic at-cost ticket discounts</strong> for every upcoming GoDesi.com party &amp; event</li>
              <li><strong>Early VIP access</strong> before public ticket pricing goes up</li>
              <li><strong>Direct partner / sponsor opportunities</strong> with Anil Aggarwal &amp; the GoDesi.com team (including NYE 2028 &amp; upcoming community galas)</li>
            </ul>
            <p><strong>See how GoDesi.com markets events organically using AI videos + human touch &amp; high tech:</strong><br/>
            <a href="${GODESI_MARKETING_YOUTUBE_PLAYLIST_URL}" style="color:#4f46e5;font-weight:700;">🎬 Watch GoDesi.com Event Marketing Videos on YouTube →</a></p>
            <p>Questions or want to discuss partnering/sponsoring our next event? Reply to this email or call/text <strong>Anil Aggarwal at 732-983-7958</strong>.</p>
            <p style="font-weight:700;">— Anil Aggarwal &amp; the GoDesi.com Team</p>
          </div>`,
        }),
        sendEmail({
          to: "godesibiz@gmail.com",
          replyTo: rawEmail,
          subject: `New GoDesi Pass / ${roleLabel[interest]} signup: ${name}`,
          html: `<p><strong>New signup from /photos/nye-2027:</strong></p><p>Role: ${escapeHtml(roleLabel[interest])}<br/>Name: ${escapeHtml(name)}<br/>Email: ${escapeHtml(rawEmail)}<br/>Phone: ${escapeHtml(phone || "—")}</p>`,
        }),
      ]);
    }

    return NextResponse.json({ ok: true });
  }

  const photoKey = String(body.photoKey ?? "").trim();
  if (!/^[a-f0-9]{16}$/.test(photoKey)) {
    return NextResponse.json({ error: "Invalid photo key." }, { status: 400 });
  }

  const photos = await getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID);
  const matched = photos.find((p) => getDrivePhotoToken(p.id) === photoKey);
  if (!matched) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  if (action === "vote") {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in on GoDesi.com to vote and earn +10 GoDesi Coins!" },
        { status: 401 },
      );
    }

    const actorHash = hashActor(`user:${user.id}`);
    const existing = await db.eventPhotoUnlock.findFirst({
      where: {
        eventId: event.id,
        method: "PHOTO_VOTE",
        postUrl: photoKey,
        ipHash: actorHash,
      },
      select: { id: true },
    });

    let coinsAwarded = 0;
    if (!existing) {
      const awarded = await awardPoints({
        userId: user.id,
        reason: "ADJUSTMENT",
        points: COINS_PER_VOTE,
        key: `nye2027-photo-vote:${photoKey}`,
        note: `Voted on NYE 2027 party photo (+${COINS_PER_VOTE} GoDesi Coins)`,
        skipReferralBonus: true,
      });
      await db.eventPhotoUnlock.create({
        data: {
          eventId: event.id,
          method: "PHOTO_VOTE",
          name: user.name || "GoDesi Member",
          email: user.email,
          postUrl: photoKey,
          ipHash: actorHash,
        },
      });
      coinsAwarded = awarded ? COINS_PER_VOTE : 0;
    }

    const voteCount = await db.eventPhotoUnlock.count({
      where: {
        eventId: event.id,
        method: "PHOTO_VOTE",
        postUrl: photoKey,
      },
    });

    return NextResponse.json({
      ok: true,
      voteCount,
      coinsAwarded,
      alreadyVoted: Boolean(existing),
    });
  }

  if (action === "remove") {
    const user = await getCurrentUser();
    const isAdmin = Boolean(user && (user.role === "ADMIN" || can(user, "events")));
    const ipActorHash = hashActor(`ip:${getClientIp(req)}`);
    const userEmail = user?.email?.toLowerCase() ?? null;
    const reason = String(body.reason ?? "").trim().slice(0, 200) || "Guest requested removal";

    const orFilters: Array<{ ipHash?: string; email?: string }> = [
      { ipHash: ipActorHash },
    ];
    if (userEmail) {
      orFilters.push({ email: userEmail });
    }

    const existing = isAdmin
      ? await db.eventPhotoUnlock.findFirst({
          where: {
            eventId: event.id,
            method: "PHOTO_REMOVE",
            postUrl: photoKey,
            rating: { gte: AUTO_REMOVE_THRESHOLD },
          },
          select: { id: true },
        })
      : await db.eventPhotoUnlock.findFirst({
          where: {
            eventId: event.id,
            method: "PHOTO_REMOVE",
            postUrl: photoKey,
            OR: orFilters,
          },
          select: { id: true },
        });

    if (!existing) {
      await db.eventPhotoUnlock.create({
        data: {
          eventId: event.id,
          method: "PHOTO_REMOVE",
          name: user?.name || "Guest",
          email: userEmail,
          postUrl: photoKey,
          ipHash: ipActorHash,
          comment: isAdmin ? `ADMIN_REMOVE: ${reason}` : reason,
          rating: isAdmin ? AUTO_REMOVE_THRESHOLD : 1,
        },
      });
    }

    const rows = await db.eventPhotoUnlock.findMany({
      where: {
        eventId: event.id,
        method: "PHOTO_REMOVE",
        postUrl: photoKey,
      },
      select: { rating: true },
    });
    const removalCount = rows.reduce((sum, r) => sum + (r.rating ?? 1), 0);
    const autoRemoved = removalCount >= AUTO_REMOVE_THRESHOLD;

    if (autoRemoved && !existing) {
      await sendEmail({
        to: "godesibiz@gmail.com",
        subject: `NYE 2027 photo auto-removed (${matched.name})`,
        html: `<p>Photo <strong>${escapeHtml(matched.name)}</strong> (token <code>${escapeHtml(photoKey)}</code>) reached ${removalCount} removal request(s) and has been automatically hidden from <code>/photos/nye-2027</code>.</p>`,
      }).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      removalCount,
      autoRemoved,
      alreadyRequested: Boolean(existing),
    });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
