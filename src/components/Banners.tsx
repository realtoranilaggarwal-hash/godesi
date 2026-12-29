import Link from "next/link";
import type { BannerSlot } from "@prisma/client";
import {
  activeBanners,
  bookedBanners,
  bookedFirst,
  HEADER_SIZE,
  SIDEBAR_SIZE,
  SIDEBAR_SLOTS,
  SKYSCRAPER_SIZE,
  slotSoldCount,
} from "@/lib/banners";
import { ActivityWall } from "@/components/ActivityWall";
import { categoryPickerGroups } from "@/components/CategoryNav";
import { TelegramJoin } from "@/components/TelegramJoin";
import { HelpClipCard } from "@/components/HelpClipCard";
import { LeftRailRadioPicker } from "@/components/QuickRadioPicker";
import { BestSingerAwardsSideBanner } from "@/components/BestSingerAwardsSideBanner";
import { CategoryTree } from "@/components/CategoryTree";
import { DjsWikiCard } from "@/components/DjsWikiPromo";
import { GodesiWikiCard } from "@/components/GodesiWikiPromo";
import { isPhoneRequest } from "@/lib/device";
import { BannerImpression } from "@/components/BannerImpression";
import { AdSenseUnit } from "@/components/AdSenseUnit";
import { HousePromo } from "@/components/HousePromo";
import { proxyImage } from "@/lib/proxyImage";
import { AD_PLACEMENTS } from "@/lib/ads";
import { ASTRO_MEDIA_KIT } from "@/lib/astrology";
import { PORTRAIT_FLYERS } from "@/lib/flyers";
import { currentSidePromo } from "@/lib/sidePromos";
import { SmallBannerRail } from "@/components/SmallBannerRail";
import { adFreeViewer } from "@/lib/profileCompletion";

/** AdSense slot ids per placement, so unsold space still earns. */
const ADSENSE_SLOTS: Partial<Record<BannerSlot, string | undefined>> = {
  HEADER: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HEADER,
  SIDEBAR: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
  SKYSCRAPER: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SKYSCRAPER,
  LEADERBOARD: process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  INCONTENT: process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  MOBILE: process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  FULLBANNER: process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  BILLBOARD: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HERO,
  HALFPAGE: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
};

type BannerRow = {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
};

function BannerLink({
  banner,
  width,
  height,
  className = "",
  sellSlot,
  sellLabel,
  media,
}: {
  banner: BannerRow;
  width: number;
  height: number;
  className?: string;
  /** Media query the banner is visible at, so CSS-hidden copies count no views. */
  media?: string;
  /** Adds a "post your banner here" line underneath, so filled spots still sell. */
  sellSlot?: BannerSlot;
  sellLabel?: string;
}) {
  const creative = (
    <a
      href={`/api/banners/${banner.id}/click`}
      target="_blank"
      rel="noreferrer sponsored"
      title={banner.title}
      className={`block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md ${className}`}
    >
      <BannerImpression id={banner.id} media={media} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxyImage(banner.imageUrl)}
        alt={banner.title}
        width={width}
        height={height}
        loading="lazy"
        className="h-auto w-full object-cover"
      />
    </a>
  );

  if (!sellSlot) return creative;

  return (
    <div className="space-y-1">
      {creative}
      <BookThisSpot
        slot={sellSlot}
        label={sellLabel ?? "post your banner here"}
      />
    </div>
  );
}

/** Empty inventory is sold, not hidden: every free slot invites an advertiser. */
function AdvertiseHere({
  label,
  height,
  width,
  slot,
  className = "",
  network = true,
}: {
  label: string;
  height: number;
  width: number;
  slot: BannerSlot;
  className?: string;
  /** False keeps ad-network units off; GoDesi's own promos fill the spot. */
  network?: boolean;
}) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const adsenseSlot = network && !isPhoneRequest() ? ADSENSE_SLOTS[slot] : undefined;

  if (client && adsenseSlot) {
    return (
      <div className={className}>
        <AdSenseUnit
          client={client}
          slotId={adsenseSlot}
          height={height}
          fallback={<HousePromo width={width} height={height} seed={label} />}
        />
        <BookThisSpot slot={slot} label={label} />
      </div>
    );
  }

  return (
    <div className={className}>
      <HousePromo width={width} height={height} seed={label} />
      <span className="sr-only">{label}</span>
      <BookThisSpot slot={slot} label={label} />
    </div>
  );
}

/** Even a filled spot stays for sale: the next advertiser can book the rotation. */
/** GoDesi's own portrait flyer while nobody has booked the half page; a new one each day. */
function RailFlyer() {
  const flyer = PORTRAIT_FLYERS[Math.floor(Date.now() / 86_400_000) % PORTRAIT_FLYERS.length];
  return (
    <div className="space-y-1">
      <Link
        href={flyer.signup}
        title={flyer.title}
        className="block overflow-hidden rounded-xl transition hover:opacity-95"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={flyer.rail}
          alt={`GoDesi flyer: ${flyer.title}. ${flyer.line}`}
          width={flyer.width}
          height={flyer.height}
          loading="lazy"
          className="h-auto w-full"
        />
      </Link>
      <Link href="/media-kit" className="block text-center text-[11px] font-semibold text-purple-700 hover:underline">
        Share this flyer · media kit →
      </Link>
    </div>
  );
}

/** One of GoDesi's own section banners, linking to its section; rotates hourly. */
function RailSidePromo() {
  const promo = currentSidePromo();
  return (
    <Link
      href={promo.href}
      title={promo.title}
      className="block overflow-hidden rounded-xl transition hover:opacity-95"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={promo.image}
        alt={`GoDesi: ${promo.title}`}
        width={promo.width}
        height={promo.height}
        loading="lazy"
        className="h-auto w-full"
      />
    </Link>
  );
}

export function BookThisSpot({
  slot,
  label,
  className = "block text-center",
}: {
  slot: BannerSlot;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={`/advertise?slot=${slot}#book`}
      className={`${className} text-[11px] font-semibold text-slate-400 hover:text-indigo-600`}
    >
      Book this spot — {label}
    </Link>
  );
}

/**
 * The sponsored rail: paid 300x250 bookings, topped up to two with rotating
 * rectangles, plus a pair of skyscrapers.
 * Showing a couple per view lets ten advertisers share the slot and keeps each
 * page view from burning everyone's impression quota at once.
 */
export async function SidebarBanners({
  categorySlug = null,
  parentSlug = null,
  network = true,
  slim = false,
  showCategories = true,
  showRectangles = true,
  wide = false,
  side = "right",
}: {
  /** False for pages kept out of the ad network (see thinContent.ts). */
  network?: boolean;
  /** Lets a category page offer its own "how it works" clip. */
  categorySlug?: string | null;
  parentSlug?: string | null;
  /** Skip the widget stack — sponsored banners only (signup-type pages). */
  slim?: boolean;
  /** Hide the category tree when a page wants a slimmer sidebar. */
  showCategories?: boolean;
  /** Hide the 300x250 rectangles when the page already renders RailRectangles above. */
  showRectangles?: boolean;
  /** Render the rail at full 300px banner width instead of 260px. */
  wide?: boolean;
  /** Render the rail on the left (e.g. business/category pages) or right. */
  side?: "left" | "right";
} = {}) {
  // The rail is hidden below lg, and rendering it for a phone anyway shipped a
  // live map, a chat poll, banner impressions and ad units nobody could see.
  if (isPhoneRequest()) return null;
  // Members still finishing their profile keep the rail's GoDesi widgets but
  // see no sponsored units.
  const adFree = await adFreeViewer();
  if (adFree && slim) return null;

  const [rectangles, halfPages, skyscrapers, rectanglesSold, categories] =
    await Promise.all([
      adFree || !showRectangles ? [] : bookedFirst("SIDEBAR", 2),
      adFree ? [] : activeBanners("HALFPAGE", 1),
      adFree ? [] : activeBanners("SKYSCRAPER", 2),
      adFree || !showRectangles ? 0 : slotSoldCount("SIDEBAR"),
      slim || !showCategories ? Promise.resolve([]) : categoryPickerGroups(),
    ]);

  return (
    <aside
      data-right-rail={side === "right" ? "" : undefined}
      data-left-rail={side === "left" ? "" : undefined}
      className={`hidden shrink-0 space-y-4 lg:block ${
        side === "left" ? "lg:order-first" : "lg:order-last"
      } ${wide ? "w-[300px]" : "w-[260px]"}`}
      aria-label="Sponsored"
    >
      {slim ? null : (
        <>
          {showCategories ? <CategoryTree groups={categories} /> : null}

          <SmallBanners embedded tree={false} show={4} />

          <LeftRailRadioPicker />

          <BestSingerAwardsSideBanner />

          <HelpClipCard categorySlug={categorySlug} parentSlug={parentSlug} />

          <GodesiWikiCard />

          <DjsWikiCard />

          <TelegramJoin compact />

          <ActivityWall />
        </>
      )}

      {adFree ? null : (
      <>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        Sponsored
      </p>
      {showRectangles ? (
        <>
          {rectangles.map((banner) => (
            <BannerLink
              key={banner.id}
              banner={banner}
              width={SIDEBAR_SIZE.width}
              height={SIDEBAR_SIZE.height}
              sellSlot="SIDEBAR"
              sellLabel="post your banner here — 300 × 250"
            />
          ))}
          {/* Show the first few unsold rectangles so the rail is visibly for sale. */}
          {Array.from({
            length: Math.min(2, Math.max(SIDEBAR_SLOTS - rectanglesSold, 0)),
          }).map((_, index) => (
            <AdvertiseHere
              key={`sidebar-open-${index}`}
              label={`300 × 250 sidebar banner · slot ${rectanglesSold + index + 1}`}
              height={SIDEBAR_SIZE.height}
              width={SIDEBAR_SIZE.width}
              slot="SIDEBAR"
              network={network}
            />
          ))}
        </>
      ) : null}
      {/* One 300x600 half page under the rectangles, if anyone has booked it. */}
      {halfPages.map((banner) => (
        <BannerLink
          key={banner.id}
          banner={banner}
          width={AD_PLACEMENTS.HALFPAGE.size.width}
          height={AD_PLACEMENTS.HALFPAGE.size.height}
          sellSlot="HALFPAGE"
          sellLabel="300 × 600 half page, shown in rotation"
        />
      ))}
      {halfPages.length ? null : <RailFlyer />}
      <RailSidePromo />
      {/* Skyscrapers run two-up so the pair fills the same 300px rail width. */}
      <div className="grid grid-cols-2 gap-3">
        {skyscrapers.slice(0, 2).map((banner) => (
          <BannerLink
            key={banner.id}
            banner={banner}
            width={SKYSCRAPER_SIZE.width}
            height={SKYSCRAPER_SIZE.height}
            sellSlot="SKYSCRAPER"
            sellLabel="your banner here"
          />
        ))}
        {Array.from({
          length: Math.max(2 - Math.min(skyscrapers.length, 2), 0),
        }).map((_, index) => (
          <AdvertiseHere
            key={`sky-open-${index}`}
            label={`160 × 600 · slot ${index + 1}`}
            height={SKYSCRAPER_SIZE.height}
            width={SKYSCRAPER_SIZE.width}
            slot="SKYSCRAPER"
            network={network}
          />
        ))}
      </div>
      </>
      )}
    </aside>
  );
}

/**
 * The 320x100 small banners stacked down the right side. Up to twenty are sent
 * so the stack can show a fresh set on each page change.
 */
export async function SmallBanners({
  show = 10,
  embedded = false,
  start = 0,
  side,
  tree = true,
  fill = false,
}: {
  show?: number;
  embedded?: boolean;
  /** Fill the height of the surrounding box with as many banners as fit. */
  fill?: boolean;
  /** Category tree above the banners; off where the page already lists them. */
  tree?: boolean;
  start?: number;
  side?: "left" | "right";
} = {}) {
  if (isPhoneRequest()) return null;
  // Members finishing their profile see no sponsors; a page's own filled
  // column shows GoDesi promos instead so it isn't left empty.
  const adFree = await adFreeViewer();
  if (adFree && !(embedded && fill)) return null;
  // Paid bookings are pinned once per page, on the right-side rail.
  const pin = !embedded && side !== "left" && !adFree;
  const [booked, banners, categories] = await Promise.all([
    pin ? bookedBanners("MOBILE") : [],
    adFree ? [] : activeBanners(["MOBILE", "WALL"], 20),
    tree && side !== "left" ? categoryPickerGroups() : [],
  ]);
  const pinned = new Set(booked.map((banner) => banner.id));
  const small = (banner: { id: string; title: string; imageUrl: string }) => ({
    id: banner.id,
    title: banner.title,
    imageUrl: proxyImage(banner.imageUrl),
  });
  return (
    <SmallBannerRail
      categories={categories}
      show={show}
      embedded={embedded}
      fill={fill}
      promosOnly={adFree}
      start={start}
      side={side}
      pinned={booked.map(small)}
      banners={banners.filter((banner) => !pinned.has(banner.id)).map(small)}
    />
  );
}

/** Two small banners under the page content, for phones only. */
export async function PhoneSmallBanners() {
  if (!isPhoneRequest() || (await adFreeViewer())) return null;
  const [booked, banners] = await Promise.all([
    bookedBanners("MOBILE"),
    activeBanners(["MOBILE", "WALL"], 20),
  ]);
  const pinned = new Set(booked.map((banner) => banner.id));
  const small = (banner: { id: string; title: string; imageUrl: string }) => ({
    id: banner.id,
    title: banner.title,
    imageUrl: proxyImage(banner.imageUrl),
  });
  return (
    <SmallBannerRail
      phone
      show={2}
      pinned={booked.map(small)}
      banners={banners.filter((banner) => !pinned.has(banner.id)).map(small)}
    />
  );
}

/** Full-width leaderboard above the footer, so long pages end on inventory. */
export async function FooterBanner() {
  if (await adFreeViewer()) return null;
  const [banner] = await activeBanners("HEADER");

  if (!banner) {
    return (
      <AdvertiseHere
        label="970 × 90 leaderboard — rotates with other advertisers"
        height={HEADER_SIZE.height}
        width={HEADER_SIZE.width}
        slot="HEADER"
      />
    );
  }

  return (
    <div className="space-y-1">
      <BannerLink
        banner={banner}
        width={HEADER_SIZE.width}
        height={HEADER_SIZE.height}
        className="mx-auto max-w-full"
      />
      <BookThisSpot slot="HEADER" label="970 × 90 leaderboard" />
    </div>
  );
}

/**
 * A standard-size unit dropped between the cards on a listing, news or event
 * page. Desktop gets the 728x90 leaderboard, phones the 320x100 — one booking
 * per size, both rotating between the advertisers sharing that slot.
 */
export async function InContentBanner({
  size = "leaderboard",
}: {
  /** Swaps the desktop unit for the 336x280 rectangle or the 468x60 banner. */
  size?: "leaderboard" | "rectangle" | "full";
}) {
  const bySize: Record<typeof size & string, BannerSlot> = {
    leaderboard: "LEADERBOARD",
    rectangle: "INCONTENT",
    full: "FULLBANNER",
  };
  if (await adFreeViewer()) return null;
  const desktopSlot = bySize[size];
  // 468x60 bookings take turns in the leaderboard spot, since affiliate
  // creatives mostly come in that size.
  const sharedSlots: BannerSlot[] =
    desktopSlot === "LEADERBOARD"
      ? ["LEADERBOARD", "FULLBANNER"]
      : [desktopSlot];
  const mobile = AD_PLACEMENTS.MOBILE.size;

  const [wide, phone] = await Promise.all([
    activeBanners(sharedSlots, 1),
    activeBanners(["MOBILE", "WALL"], 1),
  ]);

  const wideSlot = wide[0]?.slot ?? desktopSlot;
  const desktop = AD_PLACEMENTS[wideSlot].size;

  return (
    <div className="my-4" aria-label="Sponsored">
      <div className="hidden sm:block">
        {wide[0] ? (
          <BannerLink
            banner={wide[0]}
            width={desktop.width}
            height={desktop.height}
            className="mx-auto"
            sellSlot={wideSlot}
            sellLabel={`${desktop.width} × ${desktop.height}, shown in rotation`}
          />
        ) : (
          <AdvertiseHere
            label={`${desktop.width} × ${desktop.height} in-content banner`}
            width={desktop.width}
            height={desktop.height}
            slot={wideSlot}
            className="mx-auto"
          />
        )}
      </div>
      <div className="sm:hidden">
        {phone[0] ? (
          <BannerLink
            banner={phone[0]}
            width={mobile.width}
            height={mobile.height}
            className="mx-auto max-w-[320px]"
            sellSlot="MOBILE"
            sellLabel="320 × 100, shown in rotation"
          />
        ) : (
          <AdvertiseHere
            label="320 × 100 small banner"
            width={mobile.width}
            height={mobile.height}
            slot="MOBILE"
            className="mx-auto max-w-[320px]"
          />
        )}
      </div>
    </div>
  );
}

/** The 970x250 billboard at the top of the busiest listing pages. */
export async function BillboardBanner() {
  if (await adFreeViewer()) return null;
  const size = AD_PLACEMENTS.BILLBOARD.size;
  const [banner] = await activeBanners("BILLBOARD", 1);

  if (!banner) {
    return (
      <AdvertiseHere
        label="970 × 250 billboard"
        width={size.width}
        height={size.height}
        slot="BILLBOARD"
        className="mb-4 hidden sm:block"
      />
    );
  }

  return (
    <div className="mb-4 hidden sm:block">
      <BannerLink
        banner={banner}
        width={size.width}
        height={size.height}
        sellSlot="BILLBOARD"
        sellLabel="970 × 250 billboard, shown in rotation"
      />
    </div>
  );
}

/** A single in-content rectangle for narrow screens, where the rail is hidden. */
export async function InlineBanner() {
  if (await adFreeViewer()) return null;
  const [banner] = await activeBanners("SIDEBAR", 1);

  return (
    <div className="lg:hidden" aria-label="Sponsored">
      {banner ? (
        <BannerLink
          banner={banner}
          width={SIDEBAR_SIZE.width}
          height={SIDEBAR_SIZE.height}
          className="mx-auto max-w-[300px]"
          sellSlot="SIDEBAR"
          sellLabel="post your banner here — 300 × 250"
        />
      ) : (
        <AdvertiseHere
          label="300 × 250 sidebar banner"
          height={SIDEBAR_SIZE.height}
          width={SIDEBAR_SIZE.width}
          slot="SIDEBAR"
          className="mx-auto max-w-[300px]"
        />
      )}
    </div>
  );
}

/** The single full-width banner under the header. */
export async function HeaderBanner() {
  if (await adFreeViewer()) return null;
  const [banner] = await activeBanners("HEADER");

  /** Unsold, a 970×90 leaderboard is dead space above the fold on a phone. */
  if (!banner) {
    return (
      <AdvertiseHere
        label="970 × 90 header leaderboard"
        height={HEADER_SIZE.height}
        width={HEADER_SIZE.width}
        slot="HEADER"
        className="mb-4 hidden sm:block"
      />
    );
  }

  return (
    <div className="mb-4 space-y-1">
      <BannerLink
        banner={banner}
        width={HEADER_SIZE.width}
        height={HEADER_SIZE.height}
      />
      <BookThisSpot slot="HEADER" label="970 × 90 leaderboard" />
    </div>
  );
}

/**
 * Two 300x250 rectangles for a page's own right-hand column, so a short side
 * column still carries rotating sponsors (or Godesi promos when unsold).
 */
export async function RailRectangles() {
  if (await adFreeViewer()) return null;
  const banners = await bookedFirst("SIDEBAR", 2);

  return (
    <div className="space-y-4" aria-label="Sponsored">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        Sponsored
      </p>
      {banners.map((banner) => (
        <BannerLink
          key={banner.id}
          banner={banner}
          width={SIDEBAR_SIZE.width}
          height={SIDEBAR_SIZE.height}
          className="mx-auto max-w-[300px]"
          sellSlot="SIDEBAR"
          sellLabel="post your banner here — 300 × 250"
        />
      ))}
      {Array.from({ length: Math.max(2 - banners.length, 0) }).map(
        (_, index) => (
          <AdvertiseHere
            key={`rail-open-${index}`}
            label={`300 × 250 sidebar banner · profile ${index + 1}`}
            height={SIDEBAR_SIZE.height}
            width={SIDEBAR_SIZE.width}
            slot="SIDEBAR"
            className="mx-auto max-w-[300px]"
          />
        ),
      )}
    </div>
  );
}

/**
 * Left column of the astrology pages: small banners sold to astrologers only,
 * with open spots shown so an astrologer can book one.
 */
export async function AstrologerBanners({
  wide = false,
}: {
  /** Render the rail at 300px wide (e.g. on astrologer category pages). */
  wide?: boolean;
} = {}) {
  if (await adFreeViewer()) return null;
  if (isPhoneRequest()) return null;
  const placement = AD_PLACEMENTS.ASTRO;
  const banners = await activeBanners("ASTRO", placement.slots);
  const open = Math.max(placement.slots - banners.length, 0);
  return (
    <aside
      className={`hidden shrink-0 space-y-3 xl:block ${wide ? "w-[300px]" : "w-[200px]"}`}
      aria-label="Astrologers"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">
        🔮 Astrologers
      </p>
      {banners.map((banner) => (
        <BannerLink
          key={banner.id}
          banner={banner}
          width={placement.size.width}
          height={placement.size.height}
          media="(min-width: 1280px)"
        />
      ))}
      {open > 0 ? (
        <Link
          href={ASTRO_MEDIA_KIT.href}
          title="Astrologer media kit"
          className="block overflow-hidden rounded-xl border border-violet-200 shadow-sm transition hover:shadow-md"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASTRO_MEDIA_KIT.banner}
            alt="Astrologers: advertise on GoDesi, see the media kit"
            width={placement.size.width}
            height={placement.size.height}
            loading="lazy"
            className="h-auto w-full"
          />
        </Link>
      ) : null}
      {Array.from({ length: Math.min(open - 1, 2) }).map((_, index) => (
        <Link
          key={`astro-open-${index}`}
          href="/advertise?slot=ASTRO#book"
          className="flex aspect-[16/5] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 px-2 text-center text-[11px] font-semibold leading-tight text-violet-700 hover:border-violet-500 hover:bg-violet-100"
        >
          <span>Astrologers: your banner here</span>
          <span className="text-violet-500">Book this spot →</span>
        </Link>
      ))}
    </aside>
  );
}
