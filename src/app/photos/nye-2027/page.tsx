import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  getDriveFolderPhotos,
  getDrivePhotoToken,
} from "@/lib/googleDrivePhotos";
import { getNye2027PhotoStats } from "@/lib/nye2027PhotoState";
import {
  GODESI_FACEBOOK_GROUP_URL,
  GODESI_GOOGLE_REVIEW_URL,
  NYE_2027_DRIVE_FOLDER_ID,
  NYE_2027_GUEST_ALBUM_URL,
  NYE_2027_PIXIESET_URL,
  NYE_2027_REVIEW_COOKIE,
  NYE_2027_YOUTUBE_PLAYLIST_ID,
  NYE_2027_YOUTUBE_PLAYLIST_URL,
} from "@/lib/nye2028";
import { Nye2027PhotoGateClient } from "@/components/Nye2027PhotoGateClient";
import {
  Nye2027CommunityWallClient,
  type NyeShoutoutItem,
  type NyeYoutubeItem,
} from "@/components/Nye2027CommunityWallClient";
import { Card } from "@/components/ui";
import { ShareButtons } from "@/components/ShareButtons";

const NYE_2027_YOUTUBE_LIVE_URL =
  "https://www.youtube.com/live/dtyIfXkWEZ8?is=ZwHik82jejhfooKp";
const NYE_2027_YOUTUBE_LIVE_ID = "dtyIfXkWEZ8";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Official NYE 2027 Party Photos — GoDesi.com",
  description:
    "Sign in to GoDesi.com and leave a quick Google Review to view and download all 379 official high-resolution photos from our Grand New Year's Eve Party 2027 at Royal Albert's Palace.",
};

export default async function Nye2027PhotosPage() {
  const user = await getCurrentUser();
  const [photos, photoStats, reviewRows, youtubeRows] = await Promise.all([
    getDriveFolderPhotos(NYE_2027_DRIVE_FOLDER_ID),
    getNye2027PhotoStats(user?.id ?? null),
    db.eventReview.findMany({
      where: {
        hidden: false,
        event: { slug: "new-year-eves-party-2027-edison" },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        authorName: true,
        comment: true,
        rating: true,
        source: true,
        createdAt: true,
      },
    }),
    db.eventPhotoUnlock.findMany({
      where: {
        method: "YOUTUBE",
        event: { slug: "new-year-eves-party-2027-edison" },
      },
      orderBy: { createdAt: "desc" },
      take: 24,
      select: {
        id: true,
        postUrl: true,
        name: true,
        comment: true,
        createdAt: true,
      },
    }),
  ]);
  const hasUnlocked =
    Boolean(user) &&
    cookies().get(NYE_2027_REVIEW_COOKIE)?.value === user?.id;

  const initialVideos: NyeYoutubeItem[] = [];
  for (const row of youtubeRows) {
    const m = (row.postUrl ?? "").match(/(?:v=|shorts\/|live\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) {
      initialVideos.push({
        id: row.id,
        videoId: m[1],
        caption: row.comment || "NYE 2027 Party Clip",
        authorName: row.name,
        createdAt: row.createdAt.toISOString(),
      });
    }
  }
  const initialShoutouts: NyeShoutoutItem[] = reviewRows.map((row) => ({
    id: row.id,
    authorName: row.authorName,
    comment: row.comment,
    rating: row.rating,
    removable: row.source === "SHOUTOUT",
    createdAt: row.createdAt.toISOString(),
  }));

  const visiblePhotos = photos
    .map((p) => {
      const token = getDrivePhotoToken(p.id);
      return {
        key: token,
        name: p.name,
        thumbUrl: hasUnlocked
          ? p.thumbUrl
          : `/api/photos/nye-2027/image?t=${token}&w=500`,
        previewUrl: `/api/photos/nye-2027/image?t=${token}`,
        fullUrl: hasUnlocked ? p.fullUrl : "",
        downloadUrl: hasUnlocked ? p.downloadUrl : "",
        voteCount: photoStats.voteCounts.get(token) ?? 0,
        hasVoted: photoStats.votedKeys.has(token),
      };
    })
    .filter((p) => !photoStats.hiddenKeys.has(p.key));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
          Royal Albert&apos;s Palace Big Ball Room · Official DS Photography Gallery
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
          📸 Grand New Year&apos;s Eve Party 2027 — Official Photos
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-200">
          Thank you so much for the incredible love, energy, and support at our Grand New Year&apos;s Eve Party 2027! Browse all{" "}
          <strong>{photos.length} official photos</strong> and download free web copies with a{" "}
          <strong>GoDesi.com</strong> watermark right away — or log in &amp; leave a quick Google Review to unlock{" "}
          <strong>full high-resolution originals with no watermark</strong>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={NYE_2027_YOUTUBE_LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
          >
            🔴 Watch Full Live Show on YouTube ↗
          </a>
          <a
            href={NYE_2027_YOUTUBE_PLAYLIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white shadow hover:bg-rose-500"
          >
            🎬 Add &amp; Watch YouTube Party Videos ↗
          </a>
          <a
            href={NYE_2027_GUEST_ALBUM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            📱 Upload Your Own Phone Shots (Attendees Only) ↗
          </a>
          <a
            href="https://fb.me/29M06ISYtrvTK9w"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            📺 Watch Live Show on Facebook ↗
          </a>
          <a
            href={GODESI_FACEBOOK_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-sky-300/40 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-100 hover:bg-sky-500/30"
          >
            👥 Join Our Facebook Group (Updates) ↗
          </a>
          <Link
            href="/blog/thank-you-nye-2027-ds-photography-md-events-sponsors"
            className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
          >
            🙏 NYE 2027 Thank You Page →
          </Link>
        </div>
      </section>

      <Nye2027PhotoGateClient
        totalPhotoCount={visiblePhotos.length}
        initialPhotos={visiblePhotos}
        initialUnlocked={hasUnlocked}
        isLoggedIn={Boolean(user)}
        userName={user?.name ?? null}
        userEmail={user?.email ?? null}
        reviewUrl={GODESI_GOOGLE_REVIEW_URL}
        initialPixiesetUrl={hasUnlocked ? NYE_2027_PIXIESET_URL : ""}
      />

      <Card className="border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-indigo-50/70 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-black uppercase tracking-wider text-amber-700">
              💛 Support Our Community · Feedback, Reviews &amp; Share GoDesi.com
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-950">
              Loved the Party? Leave a Quick Review &amp; Share GoDesi.com!
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              Your review and word-of-mouth help us keep hosting organic, high-energy community events and spotlighting local Desi businesses. Share the <strong>GoDesi.com</strong> search &amp; community link with friends and family below!
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={GODESI_GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-amber-400"
            >
              ⭐ Leave a Google Review ↗
            </a>
            <a
              href="#guest-feedback-wall"
              className="rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
            >
              💬 Write Event Feedback ↓
            </a>
            <a
              href={GODESI_FACEBOOK_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
            >
              👥 Join Facebook Group ↗
            </a>
          </div>
        </div>
        <div className="mt-4 border-t border-amber-200/70 pt-4">
          <ShareButtons
            url="https://godesi.com"
            title="GoDesi.com — Discover Desi Events, Local Businesses & Community in the USA"
          />
        </div>
      </Card>

      <Card className="border-amber-300 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-amber-300">
              🔴 Official Full Live Show Replay · DS Photography &amp; Videography
            </p>
            <h2 className="mt-1 text-xl font-black text-white">
              Watch the Full NYE 2027 YouTube Live Broadcast
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Relive the Grand New Year&apos;s Eve Party 2027 live show from Royal Albert&apos;s Palace Big Ball Room right here.
            </p>
          </div>
          <a
            href={NYE_2027_YOUTUBE_LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-amber-300"
          >
            ▶ Open Live Replay on YouTube ↗
          </a>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-white/15 bg-black shadow-sm">
          <div className="aspect-video w-full">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${NYE_2027_YOUTUBE_LIVE_ID}`}
              title="Grand New Year's Eve Party 2027 — Official YouTube Live Show Replay"
              className="h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </Card>

      <Card className="border-rose-200 bg-gradient-to-br from-rose-50/80 via-white to-amber-50/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-rose-600">
              🎬 Official Collaborative YouTube Playlist · Dec 31, 2026
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-950">
              Watch &amp; Upload Your NYE 2027 Party Videos on YouTube
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Have YouTube clips or Shorts from Royal Albert&apos;s Palace Big Ball Room? Open our shared playlist below to add your videos so everyone can watch them live right here!
            </p>
          </div>
          <a
            href={NYE_2027_YOUTUBE_PLAYLIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-black text-white shadow hover:bg-rose-700"
          >
            ➕ Add Your Videos to YouTube Playlist ↗
          </a>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-rose-200/80 bg-black shadow-sm">
          <div className="aspect-video w-full">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/videoseries?list=${NYE_2027_YOUTUBE_PLAYLIST_ID}`}
              title="Happy New Year Party Videos 2027 at Royal Albert Palace Ball Room"
              className="h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </Card>

      <Nye2027CommunityWallClient
        isLoggedIn={Boolean(user)}
        isAdmin={Boolean(user && (user.role === "ADMIN" || can(user, "events")))}
        initialShoutouts={initialShoutouts}
        initialVideos={initialVideos}
      />

      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-amber-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-sm font-black text-indigo-950">
              🤝 Thank You from Mr. Anil Aggarwal &amp; the GoDesi.com Team
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              Anytime you, your family, or friends need help with{" "}
              <strong>Real Estate</strong>, <strong>Life Insurance</strong>,{" "}
              <strong>Mortgages</strong>, <strong>Business / Real Estate Marketing</strong>, or{" "}
              <strong>Notary Public</strong> services, Mr. Anil Aggarwal (Broker Manager, Realtor® &amp; Notary) is here all year to help.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="tel:+17329837958"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Call / Text 732-983-7958
            </a>
            <Link
              href="/anil-aggarwal"
              className="rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
            >
              Book Office Appointment →
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
