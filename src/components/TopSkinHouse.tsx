"use client";

import { useEffect, useState } from "react";
import { OfferCountdown } from "@/components/OfferCountdown";

const BOOK_STRIP_URL = "/advertise?slot=SKIN#book";
const TRAFFIC_URL = "/traffic";

/** New Year's Eve 2026 midnight, New York time. */
const NYE_MIDNIGHT = "2027-01-01T00:00:00-05:00";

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
    line: "Buy Tickets",
    colors: "border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100",
    countdownTo: NYE_MIDNIGHT,
  },
  {
    slug: "nye-thanks",
    href: "https://www.newyearevesparty.com/blog/thank-you-nye-2026",
    emoji: "📸",
    title: "Thank you for NYE 2026",
    shortTitle: "NYE 2026 photos",
    line: "See the photo album · Book NYE 2027",
    colors:
      "border-indigo-400 bg-indigo-50 text-indigo-900 hover:bg-indigo-100",
    countdownTo: NYE_MIDNIGHT,
    external: true,
  },
  {
    slug: "book-me",
    href: BOOK_STRIP_URL,
    emoji: "📣",
    title: "Book me for {price} per month",
    shortTitle: "Book me · {price}/mo",
    line: "your business at the top of every page",
    colors: "border-emerald-500 bg-emerald-50 text-emerald-900",
    showReach: true,
  },
];

function live(creative: SkinCreative, now: number) {
  return (
    !creative.countdownTo || new Date(creative.countdownTo).getTime() > now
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

  useEffect(() => {
    const now = Date.now();
    const options = SKIN_HOUSE.filter((item) => live(item, now));
    setCreative(options[Math.floor(Math.random() * options.length)] ?? null);
  }, []);

  if (!creative) {
    return (
      <div
        className={`${layout.box} w-full rounded-lg border-2 border-slate-200`}
      />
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
