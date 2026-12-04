"use client";

import { useEffect, useState } from "react";
import { OfferCountdown } from "@/components/OfferCountdown";
import {
  NYE_MIDNIGHT,
  NYE_STRIP_ENDS,
  NYE_STRIP_IMAGE,
} from "@/lib/nyeTopStrip";

const TRAFFIC_URL = "/traffic";

/** GoDesi's own top-strip creatives, rotated while the SKIN slot is unsold. */
type SkinCreative = {
  slug: string;
  href: string;
  emoji: string;
  title: string;
  /** Shorter title for phones. */
  shortTitle: string;
  line: string;
  /** Tailwind border/background/text classes; kept as literals so Tailwind ships them. */
  colors: string;
  countdownTo?: string;
  /** Wide banner art shown in the row variant instead of words. */
  image?: string;
  /** Stops showing `image` at this time, falling back to the text strip until `countdownTo`. */
  imageEndsAt?: string;
  external?: boolean;
  /** Adds "N people saw me" linked to the traffic page; titles may use `{price}`. */
  showReach?: boolean;
};

const SKIN_HOUSE: SkinCreative[] = [
  {
    slug: "nye",
    href: "/nye2027",
    emoji: "🎆",
    title: "New Year's Eve Party 2027",
    shortTitle: "NYE 2027",
    line: "Day tickets going fast — Buy Tickets",
    colors: "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100",
    countdownTo: NYE_MIDNIGHT,
    image: NYE_STRIP_IMAGE,
    imageEndsAt: NYE_STRIP_ENDS,
  },
];

function live(creative: SkinCreative, now: number) {
  return (
    !creative.countdownTo || new Date(creative.countdownTo).getTime() > now
  );
}

function imageLive(creative: SkinCreative, now: number) {
  return (
    Boolean(creative.image) &&
    (!creative.imageEndsAt || new Date(creative.imageEndsAt).getTime() > now)
  );
}

/** Literal class sets so Tailwind ships them: "row" goes short below sm, "header" is always short. */
const LAYOUT = {
  row: {
    box: "h-9 gap-1.5 px-2 sm:gap-2 sm:px-3",
    short: "sm:hidden",
    long: "hidden sm:inline",
    /** The book-me strip carries more words, so its long copy waits for lg. */
    reachShort: "lg:hidden",
    reachLong: "hidden lg:inline",
    timer: "text-[11px] sm:text-xs",
  },
  header: {
    box: "h-8 gap-1.5 px-2",
    short: "",
    long: "hidden",
    reachShort: "",
    reachLong: "hidden",
    timer: "text-[11px]",
  },
} as const;

/** Picks one house creative per page view, in the browser. */
const COMPACT = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function TopSkinHouse({
  variant = "row",
  monthVisitors = null,
  stripPrice = "$100",
}: {
  variant?: keyof typeof LAYOUT;
  /** Site visitors in the last 30 days, for the "book me" strip. */
  monthVisitors?: number | null;
  /** The top strip's monthly price in the visitor's currency. */
  stripPrice?: string;
}) {
  const layout = LAYOUT[variant];
  const [creative, setCreative] = useState<SkinCreative | null>(null);
  const [showImage, setShowImage] = useState(false);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const now = Date.now();
    const options = SKIN_HOUSE.filter((item) => live(item, now));
    const chosen = options[Math.floor(Math.random() * options.length)] ?? null;
    setCreative(chosen);
    setShowImage(chosen ? imageLive(chosen, now) : false);
    setPicked(true);
  }, []);

  if (picked && !creative) return null;

  if (!creative) {
    return (
      <div
        className={`${layout.box} w-full rounded-lg border-2 border-slate-200`}
      />
    );
  }

  if (showImage && creative.image && variant === "row") {
    return (
      <a
        href={creative.href}
        aria-label={`${creative.title} — ${creative.line}`}
        className="flex h-[76px] w-full min-w-0 items-center justify-center gap-6 overflow-hidden rounded-lg bg-gradient-to-r from-indigo-950 via-fuchsia-950 to-indigo-950 sm:h-24 lg:h-28"
      >
        <span className="hidden flex-1 flex-col items-end text-right md:flex">
          <span className="text-lg font-black text-amber-300 lg:text-xl">
            🎆 Day tickets going fast
          </span>
          <span className="text-xs font-semibold text-white/80 lg:text-sm">
            {creative.title}
          </span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={creative.image}
          alt={creative.title}
          className="h-full w-auto max-w-full object-contain"
        />
        <span className="hidden flex-1 flex-col items-start gap-1.5 md:flex">
          {creative.countdownTo ? (
            <span className="text-sm font-semibold text-white">
              ⏳ <OfferCountdown endsAt={creative.countdownTo} />
            </span>
          ) : null}
          <span className="rounded-full bg-yellow-400 px-4 py-1.5 text-sm font-black text-slate-900 shadow">
            Buy Tickets →
          </span>
        </span>
      </a>
    );
  }

  if (creative.showReach) {
    return (
      <div
        className={`flex w-full min-w-0 items-center justify-center rounded-lg border-2 text-sm font-semibold ${layout.box} ${creative.colors}`}
      >
        <a href={creative.href} className="min-w-0 truncate hover:underline">
          <span aria-hidden>{creative.emoji} </span>
          <span className={layout.reachShort}>
            {creative.shortTitle.replace("{price}", stripPrice)}
          </span>
          <span className={layout.reachLong}>
            {creative.title.replace("{price}", stripPrice)}
          </span>
          <span className={`${layout.reachLong} font-normal`}>
            {" "}
            — {creative.line}
          </span>
        </a>
        {monthVisitors ? (
          <a
            href={TRAFFIC_URL}
            className={`shrink-0 font-normal underline hover:text-emerald-700 ${layout.timer}`}
          >
            <span aria-hidden>👀 </span>
            <span className={layout.reachShort}>
              {COMPACT.format(monthVisitors)} saw me
            </span>
            <span className={layout.reachLong}>
              {monthVisitors.toLocaleString("en-US")} people saw me in the last
              30 days
            </span>
          </a>
        ) : null}
        <a href={creative.href} className="shrink-0 hover:underline">
          Book →
        </a>
      </div>
    );
  }

  return (
    <a
      href={creative.href}
      {...(creative.external
        ? { target: "_blank", rel: "noreferrer sponsored" }
        : {})}
      className={`flex w-full min-w-0 items-center justify-center rounded-lg border-2 text-sm font-semibold ${layout.box} ${creative.colors}`}
    >
      <span className="truncate">
        <span aria-hidden>{creative.emoji} </span>
        <span className={layout.short}>{creative.shortTitle}</span>
        <span className={layout.long}>{creative.title}</span>
        <span className={layout.long}> — {creative.line}</span>
      </span>
      {creative.countdownTo ? (
        <span className={`shrink-0 ${layout.timer}`}>
          <OfferCountdown endsAt={creative.countdownTo} />
        </span>
      ) : null}
      <span className={`shrink-0 ${layout.short}`}>
        {creative.countdownTo ? "Tickets →" : "→"}
      </span>
    </a>
  );
}
