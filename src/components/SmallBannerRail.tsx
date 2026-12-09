"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BannerImpression } from "@/components/BannerImpression";
import { HOUSE_BANNERS } from "@/components/houseBanners";
import { CategoryTree } from "@/components/CategoryTree";
import type { PickerGroup } from "@/components/CategoryPicker";

/** Leads every rail's GoDesi promos: sells the slot with its live stats. */
const AD_STATS_BANNER = {
  src: "/banners/advertise-stats-320x100.png",
  title: "Advertise here — see every view & click on your own live dashboard",
};

export type SmallBanner = { id: string; title: string; imageUrl: string };

/** Rail width plus the gap beside it. */
const RAIL_SPACE = 320 + 24;

/**
 * Width the page's content really uses. A plain block that only wraps other
 * blocks (e.g. a centred `max-w-3xl` column) is as wide as its widest child,
 * a block of text is as wide as its lines, and a row of columns where one grows is as wide as its columns added up.
 */
function usedWidth(element: Element, depth = 0): number {
  const width = element.getBoundingClientRect().width;
  const style = getComputedStyle(element);
  const children = Array.from(element.children).filter((child) => {
    const childStyle = getComputedStyle(child);
    return (
      childStyle.display !== "none" &&
      childStyle.position !== "absolute" &&
      childStyle.position !== "fixed"
    );
  });
  if (depth > 5 || children.length === 0) return width;

  if (style.display === "flex") {
    const columns =
      style.flexDirection === "row" &&
      style.flexWrap === "nowrap" &&
      !style.justifyContent.startsWith("space-") &&
      children.some(
        (child) => parseFloat(getComputedStyle(child).flexGrow) > 0,
      );
    if (!columns) return width;
    const gap = parseFloat(style.columnGap) || 0;
    const total = children.reduce(
      (sum, child) => sum + usedWidth(child, depth + 1),
      gap * (children.length - 1),
    );
    return Math.min(width, total);
  }

  if (style.display !== "block") return width;
  if (
    children.some((child) =>
      getComputedStyle(child).display.startsWith("inline"),
    )
  ) {
    // Lines of text: as wide as the text itself, e.g. a short right-aligned
    // "views" line under the page would otherwise count as the full width.
    const range = document.createRange();
    range.selectNodeContents(element);
    const text =
      range.getBoundingClientRect().width +
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight);
    return Math.min(width, text);
  }
  return Math.max(...children.map((child) => usedWidth(child, depth + 1)));
}

/** Sections where the page needs the full width and ads would be in the way. */
const HIDDEN_ON = [
  "/admin",
  "/login",
  "/forgot-password",
  "/dashboard",
  // Sell / post forms: keep the seller on the form.
  "/listings/new",
];

/**
 * A stack of 320x100 banners. The root layout stays mounted between pages, so
 * the next set of banners rotates in on every page change.
 */
export function SmallBannerRail({
  banners,
  show,
  embedded = false,
  start = 0,
  side = "right",
  categories = [],
  fill = false,
  phone = false,
  promosOnly = false,
  pinned = [],
}: {
  banners: SmallBanner[];
  /** Paid bookings shown first, in order, on every page; `banners` rotate after them. */
  pinned?: SmallBanner[];
  /** Category tree shown above the banners. */
  categories?: PickerGroup[];
  show: number;
  /** Inside a page's own right column rather than the site-wide rail. */
  embedded?: boolean;
  /** Index of the first banner, so two stacks on one page differ. */
  start?: number;
  /** Which side of the page the site-wide rail sits on. */
  side?: "left" | "right";
  /** As many banners as fit the height of the box it sits in. */
  fill?: boolean;
  /** Under the page content on phones, where there is no side rail. */
  phone?: boolean;
  /** GoDesi promos only: no "advertise" tiles, for ad-free viewers. */
  promosOnly?: boolean;
}) {
  const pathname = usePathname();
  const [offset, setOffset] = useState(start);
  const firstPath = useRef(pathname);
  const railRef = useRef<HTMLElement>(null);
  const [roomFor, setRoomFor] = useState<string | null>(null);
  const hasRoom = roomFor === pathname;
  const fillRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<number | null>(null);
  // Both site-wide rails match the height of the page beside them so neither side looks taller than the other.
  const fills = fill || (!embedded && !phone);

  useEffect(() => {
    const box = fillRef.current;
    if (!fills || !box) return;
    const measure = () => {
      const { width, height } = box.getBoundingClientRect();
      if (width <= 0 || height <= 0) {
        setFit(0);
        return;
      }
      // Count how many 320x100 slots fit below the "Sponsored" label.
      setFit(Math.max(0, Math.floor((height - 16) / (width / 3 + 12))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fills, hasRoom]);

  useEffect(() => {
    if (embedded || phone) return;
    const rail = railRef.current;
    const page =
      side === "left" ? rail?.nextElementSibling : rail?.previousElementSibling;
    const main = rail?.parentElement;
    if (!page || !main) return;

    const check = () => {
      const mainStyle = getComputedStyle(main);
      const inner =
        main.clientWidth -
        parseFloat(mainStyle.paddingLeft) -
        parseFloat(mainStyle.paddingRight);
      // A page with its own sponsored column keeps the left rail only.
      const ownRail = !!page.querySelector("[data-right-rail]");
      setRoomFor(
        pathname !== "/" &&
          window.innerWidth >= 1280 &&
          !(ownRail && side === "right") &&
          usedWidth(page) + RAIL_SPACE * (side === "left" && !ownRail ? 2 : 1) <
            inner - 2
          ? pathname
          : null,
      );
    };

    check();
    const settle = window.setTimeout(check, 600);
    const observer = new ResizeObserver(check);
    observer.observe(page);
    window.addEventListener("resize", check);
    return () => {
      window.clearTimeout(settle);
      observer.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [pathname, embedded, phone, side]);

  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    // A step that is a multiple of the inventory would bring back the same order.
    let step = show;
    while (
      (banners.length > 1 && step % banners.length === 0) ||
      (HOUSE_BANNERS.length > 1 && step % HOUSE_BANNERS.length === 0)
    ) {
      step += 1;
    }
    setOffset((value) => value + step);
  }, [pathname, show, banners.length]);

  if (
    (!embedded || phone) &&
    HIDDEN_ON.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return null;
  }

  // Desktop rails keep their size: paid banners get priority before the booking tile.
  const slots = fills
    ? Math.min(
        fit ?? 0,
        pinned.length + banners.length + HOUSE_BANNERS.length + 2,
      )
    : show;
  const visiblePinned = fills ? pinned.slice(0, slots) : pinned;
  const remaining = Math.max(0, slots - visiblePinned.length);
  const showBookSpot =
    !promosOnly &&
    (!fills || remaining >= 2 || (remaining === 1 && banners.length === 0));
  const count = phone
    ? slots
    : fills
      ? Math.max(0, remaining - (showBookSpot ? 1 : 0))
      : Math.max(0, slots - visiblePinned.length);
  const visible = Array.from(
    { length: Math.min(count, banners.length) },
    (_, index) => banners[(offset + index) % banners.length],
  );
  const showAdStats = !promosOnly && count > visible.length;
  const house = Array.from(
    { length: Math.max(0, count - visible.length - (showAdStats ? 1 : 0)) },
    (_, index) => HOUSE_BANNERS[(offset + index) % HOUSE_BANNERS.length],
  );

  const stack = (
    <div
      className="space-y-3"
      aria-label={
        visiblePinned.length || visible.length ? "Sponsored" : "Explore GoDesi"
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {visiblePinned.length || visible.length ? "Sponsored" : "Explore GoDesi"}
      </p>
      {[...visiblePinned, ...visible].map((banner) => (
        <a
          key={banner.id}
          href={`/api/banners/${banner.id}/click`}
          target="_blank"
          rel="noreferrer sponsored"
          title={banner.title}
          className="block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
        >
          <BannerImpression id={banner.id} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={banner.imageUrl}
            alt={banner.title}
            width={320}
            height={100}
            loading="lazy"
            className="h-auto w-full object-cover"
          />
        </a>
      ))}
      {showAdStats ? (
        <Link
          href="/advertise"
          title={AD_STATS_BANNER.title}
          data-house-banner="advertise-stats"
          className="block overflow-hidden rounded-xl shadow-sm transition hover:shadow-md"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={AD_STATS_BANNER.src}
            alt={AD_STATS_BANNER.title}
            width={320}
            height={100}
            loading="lazy"
            className="h-auto w-full"
          />
        </Link>
      ) : null}
      {house.map((banner) => (
        <Link
          key={banner.slug}
          href={banner.href}
          target={banner.href.startsWith("http") ? "_blank" : undefined}
          rel={
            banner.href.startsWith("http") ? "noopener noreferrer" : undefined
          }
          data-house-banner={banner.slug}
          className={`relative flex aspect-[3/1] w-full items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-br px-4 text-white shadow-sm transition hover:shadow-md ${banner.colors}`}
        >
          <span
            aria-hidden
            className="absolute -right-5 -top-6 h-20 w-20 rounded-full bg-white/15"
          />
          <span
            aria-hidden
            className="absolute -bottom-8 right-10 h-16 w-16 rounded-full bg-white/10"
          />
          <span aria-hidden className="text-4xl drop-shadow">
            {banner.emoji}
          </span>
          <span className="relative min-w-0">
            <span className="block text-lg font-black leading-tight">
              {banner.title}
            </span>
            <span className="block text-xs leading-snug text-white/90">
              {banner.line}
            </span>
            <span className="mt-1 inline-block rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
              GoDesi.com →
            </span>
          </span>
        </Link>
      ))}
      {showBookSpot ? (
        <Link
          href="/advertise?slot=MOBILE#book"
          className="flex aspect-[16/5] w-full items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-3 text-center text-xs font-semibold text-slate-500 hover:border-indigo-400 hover:text-indigo-600"
        >
          Your 320 × 100 banner here — book this spot
        </Link>
      ) : null}
    </div>
  );

  if (fill) {
    return (
      <div ref={fillRef} className="h-full overflow-hidden">
        {stack}
      </div>
    );
  }

  if (phone) {
    return <div className="mx-auto mt-6 max-w-sm lg:hidden">{stack}</div>;
  }

  if (embedded) {
    return categories.length ? (
      <div className="space-y-4">
        <CategoryTree groups={categories} />
        {stack}
      </div>
    ) : (
      stack
    );
  }

  return (
    <aside
      ref={railRef}
      data-site-rail={side}
      className={hasRoom ? "w-[320px] shrink-0" : "hidden"}
    >
      {hasRoom && fills ? (
        <div className="flex h-full flex-col gap-4">
          {categories.length ? (
            <div className="shrink-0">
              <CategoryTree groups={categories} />
            </div>
          ) : null}
          <div ref={fillRef} className="relative min-h-0 flex-1">
            {fit && fit > 0 ? (
              <div className="absolute inset-0 overflow-hidden">{stack}</div>
            ) : null}
          </div>
        </div>
      ) : hasRoom ? (
        <div className="space-y-4">
          {categories.length ? <CategoryTree groups={categories} /> : null}
          {stack}
        </div>
      ) : null}
    </aside>
  );
}
