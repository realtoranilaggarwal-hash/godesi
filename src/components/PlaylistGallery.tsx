import Link from "next/link";
import { PlaylistPlayer } from "@/components/PlaylistPlayer";
import { MEDIA_UPGRADE_HREF, MEDIA_UPGRADE_PRICE_USD } from "@/lib/plans";
import {
  FEED_LIMIT,
  playlistId,
  playlistPageUrl,
  playlistPreview,
} from "@/lib/youtubePlaylist";

/**
 * A member's public YouTube playlist: YouTube's playlist player (every video),
 * plus the newest ones as tiles when the feed is readable. YouTube serves the
 * videos and thumbnails; Godesi stores only the link.
 */
export async function PlaylistGallery({
  url,
  owner,
  heading = "Videos",
  compact = false,
  limit = null,
  showUpgrade = false,
}: {
  url: string | null;
  owner: string;
  heading?: string;
  /** Sidebar-sized player, for pages that already lead with a big video. */
  compact?: boolean;
  /** Free plan: show only this many of the newest videos; null shows the whole playlist. */
  limit?: number | null;
  /** The owner is looking at a limited playlist: show the upgrade link. */
  showUpgrade?: boolean;
}) {
  const id = playlistId(url);
  if (!id) return null;

  const preview = await playlistPreview(id);
  const { title } = preview;
  const limited = limit !== null;
  const videos = limited ? preview.videos.slice(0, limit) : preview.videos;
  const page = playlistPageUrl(id);

  if (limited && !videos.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
        <a
          href={page}
          target="_blank"
          rel="noreferrer nofollow"
          className="mt-3 block rounded-xl bg-slate-50 p-4 text-sm text-slate-600"
        >
          ▶️ Watch {owner}&apos;s videos on YouTube →
        </a>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">{heading}</h2>
        <a
          href={page}
          target="_blank"
          rel="noreferrer nofollow"
          className="text-sm font-semibold text-indigo-700 underline"
        >
          Open on YouTube →
        </a>
      </div>
      {title ? <p className="text-sm text-slate-500">{title}</p> : null}

      <div className={compact ? "mt-3 max-w-sm" : "mt-3"}>
        <PlaylistPlayer
          playlistId={id}
          videos={videos}
          owner={owner}
          compact={compact}
          limited={limited}
        />
      </div>
      {limited && preview.videos.length > videos.length ? (
        <p className="mt-2 text-xs text-slate-500">
          Showing the newest {videos.length} videos — open on YouTube for the
          rest.
        </p>
      ) : null}
      {limited && showUpgrade ? (
        <Link
          href={MEDIA_UPGRADE_HREF}
          className="mt-2 block rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
        >
          🔓 Free plan shows {videos.length} videos from your playlist. Upgrade
          to Featured for ${MEDIA_UPGRADE_PRICE_USD} a year to show the whole
          playlist →
        </Link>
      ) : null}
      {!limited && videos.length >= FEED_LIMIT ? (
        <p className="mt-2 text-xs text-slate-500">
          Newest {FEED_LIMIT} shown as tiles — press the player&apos;s next
          button (⏭) or open on YouTube for the rest.
        </p>
      ) : null}
      {!videos.length ? (
        <p className="mt-2 text-xs text-slate-500">
          Press the player&apos;s next button (⏭) for the next video. If nothing
          plays, make sure the playlist is Public or Unlisted on YouTube.
        </p>
      ) : null}
    </section>
  );
}
