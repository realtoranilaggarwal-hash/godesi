import Link from "next/link";
import type { EliteEntry } from "@prisma/client";
import { PlaceLink } from "@/components/PlaceLink";
import {
  ELITE_BADGES,
  readEliteBooking,
  resolveEliteBusinessLink,
  showsContact,
} from "@/lib/elite";
import { whatsappLink } from "@/lib/format";
import { StaffEditLink } from "@/components/StaffEditLink";
import { playlistEmbedUrl, videoEmbedUrl } from "@/lib/video";
import { thumbImage } from "@/lib/proxyImage";
import { ElitePhoto } from "@/components/ElitePhoto";

export type EliteCardEntry = EliteEntry & {
  user?: {
    username: string | null;
    name: string;
    business?: { slug: string; name: string; status: string } | null;
  } | null;
};

/** Uniform AAE-style portrait card for every GoDesi Elite member. */
export function EliteCard({
  entry,
}: {
  entry: EliteCardEntry;
  size?: "large" | "medium" | "small";
}) {
  const badge = ELITE_BADGES[entry.badge];
  const hasVideo = Boolean(
    videoEmbedUrl(entry.videoUrl ?? entry.interviewUrl) ??
      playlistEmbedUrl(entry.playlistUrl),
  );
  // Written by our team from public record, waiting for the person to take over.
  const unclaimed = Boolean(entry.sourceUrl) && entry.userId === null;
  const profileHref = `/desi-elite/${entry.slug}${unclaimed ? "?claim=1" : ""}`;
  const photoSrc = entry.photoUrl ? thumbImage(entry.photoUrl, 384) : null;
  const personalHref = entry.user?.username ? `/${entry.user.username}` : null;
  const businessLink = resolveEliteBusinessLink(entry);
  const booking = readEliteBooking(entry.storySheet);

  return (
    <article
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${badge.card}`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100">
        <Link href={profileHref} className="block h-full w-full">
          <ElitePhoto
            src={photoSrc}
            alt={entry.fullName}
            title={entry.photoCredit ?? undefined}
            className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
            fallbackClassName="h-full w-full object-contain p-10 opacity-90"
          />
        </Link>
        <span
          className={`pointer-events-none absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide shadow ${badge.ribbon}`}
        >
          {badge.label}
        </span>
        <StaffEditLink
          href={`/admin/desi-elite?entry=${entry.id}`}
          className="absolute right-3 top-3"
          label="✏️ Edit"
        />
        {entry.availableForEvents ? (
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-emerald-600/95 px-2.5 py-0.5 text-[11px] font-bold text-white shadow backdrop-blur-sm">
            🎤 Available
          </span>
        ) : null}
        {hasVideo ? (
          <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
            ▶ Video
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
        <Link
          href={profileHref}
          className="line-clamp-2 text-base font-black leading-snug text-slate-900 hover:text-indigo-600"
        >
          {entry.fullName}
        </Link>

        {entry.businessName ? (
          <p className="truncate text-sm font-semibold text-slate-700">
            {entry.businessName}
          </p>
        ) : null}

        <p className="text-xs font-medium text-slate-500">
          <span>{entry.category}</span>
          {entry.city || entry.country ? " · " : null}
          <PlaceLink city={entry.city} country={entry.country} />
        </p>

        {entry.awardTitle ? (
          <p className="mt-0.5 inline-block self-start rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-0.5 text-[11px] font-black text-white">
            🏆 {entry.awardTitle}
            {entry.awardYear ? ` ${entry.awardYear}` : ""}
          </p>
        ) : null}

        {entry.awards.length ? (
          <p className="truncate text-[11px] font-semibold text-amber-800">
            🏅 {entry.awards.slice(0, 2).join(" · ")}
            {entry.awards.length > 2 ? ` +${entry.awards.length - 2}` : ""}
          </p>
        ) : null}

        {entry.talents.length ? (
          <ul className="mt-0.5 flex flex-wrap gap-1">
            {entry.talents.slice(0, 3).map((talent) => (
              <li
                key={talent}
                className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800"
              >
                {talent}
              </li>
            ))}
            {entry.talents.length > 3 ? (
              <li className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                +{entry.talents.length - 3}
              </li>
            ) : null}
          </ul>
        ) : null}

        {entry.shortBio ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
            {entry.shortBio}
          </p>
        ) : null}

        {showsContact(entry.badge) && (entry.contactPhone || entry.websiteUrl) ? (
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
            {entry.contactPhone ? (
              <a
                href={whatsappLink(entry.contactPhone)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-700"
              >
                WhatsApp
              </a>
            ) : null}
            {entry.websiteUrl ? (
              <a
                href={entry.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-slate-700 hover:bg-slate-50"
              >
                Website
              </a>
            ) : null}
          </div>
        ) : null}

        {booking ? (
          <p className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-900">
            🎤 {booking.services.slice(0, 2).join(" · ") || "Available for booking"}
            {booking.fee ? ` — ${booking.fee}` : ""}
          </p>
        ) : null}

        {personalHref || businessLink ? (
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {personalHref ? (
              <Link
                href={personalHref}
                className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700 hover:bg-indigo-100"
              >
                👤 Professional profile →
              </Link>
            ) : null}
            {businessLink ? (
              <Link
                href={businessLink.href}
                className="rounded-lg border border-amber-300 bg-amber-50/70 px-2.5 py-1 text-amber-950 hover:bg-amber-100"
              >
                🏢 {businessLink.label} →
              </Link>
            ) : null}
          </div>
        ) : null}

        {unclaimed ? (
          <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
            Unclaimed — is this you?
          </p>
        ) : null}

        <Link
          href={profileHref}
          className="mt-auto pt-2 text-xs font-bold text-indigo-600 hover:underline"
        >
          {unclaimed ? "View & claim profile →" : "View profile →"}
        </Link>
      </div>
    </article>
  );
}
