import { buyThisSpotFor } from "@/lib/adCreatives";

/**
 * A designed stand-in for an unsold placement: GoDesi's "Buy this spot" creative
 * for the slot's shape, or brand artwork cropped to it, so empty inventory still
 * looks intentional and sells itself.
 */
function artworkFor(width: number, height: number) {
  const creative = buyThisSpotFor(width, height);
  if (creative) return creative.src;
  if (height > width) return "/ad-skyscraper.jpg";
  return width / height > 2 ? "/ad-leaderboard.jpg" : "/ad-sidebar.jpg";
}

export function AdPreview({
  width,
  height,
  /** Caps the drawn height (px), shrinking the width to keep the shape. */
  maxHeight,
  showSize = true,
  className = "",
}: {
  width: number;
  height: number;
  maxHeight?: number;
  showSize?: boolean;
  className?: string;
}) {
  const shownWidth = maxHeight
    ? Math.min(width, (maxHeight * width) / height)
    : width;
  return (
    <div
      style={{ aspectRatio: `${width} / ${height}`, maxWidth: shownWidth }}
      className={`relative mx-auto w-full overflow-hidden rounded-xl ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={artworkFor(width, height)}
        alt="Buy this spot: advertise to the desi community on GoDesi"
        loading="lazy"
        className="h-full w-full object-cover"
      />
      {showSize ? (
        <span className="absolute bottom-1 left-1 rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {width} × {height}
        </span>
      ) : null}
    </div>
  );
}
