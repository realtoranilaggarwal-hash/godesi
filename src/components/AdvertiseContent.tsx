import { TopStripPreview } from "@/components/TopStripPreview";
import type { BannerSlot } from "@prisma/client";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  AD_DURATIONS,
  AD_IMPRESSION_PACKS,
  AD_PLACEMENTS,
  AD_SLOT_ORDER,
  durationDiscount,
  formatAdImpressionPrice,
  formatAdPrice,
  placementSpec,
  formatCpm,
  packDiscount,
} from "@/lib/ads";
import { requestCurrency } from "@/lib/currency";
import {
  RESOURCE_CPM,
  RESOURCE_PACKS,
  formatResourcePrice,
} from "@/lib/resources";
import { AdCostComparison } from "@/components/AdCostComparison";
import { AdPriceMap } from "@/components/AdPriceMap";
import { AdPreview } from "@/components/AdPreview";
import { AdBookingForm } from "@/components/forms/AdBookingForm";
import { WallPromo } from "@/components/WallPromo";
import { DesignHelp } from "@/components/DesignHelp";
import { Alert, Card, LinkButton } from "@/components/ui";
import { BUY_THIS_SPOT_SIZES } from "@/lib/adCreatives";
import { PlaylistGallery } from "@/components/PlaylistGallery";
import { GODESI_PLAYLISTS } from "@/lib/youtubePlaylist";

const ERRORS: Record<string, string> = {
  cancelled: "Checkout was cancelled — you have not been charged.",
  stripe_unavailable: "Card payments are not configured yet. Please email us.",
  stripe_session: "We could not start the checkout. Please try again.",
  coupon: "That coupon code is not valid for advertising.",
};

/** Names the slot and longest term a code is locked to, from the redirect's query. */
function couponSlotError(slot?: string, months?: string) {
  const placement = AD_SLOT_ORDER.includes(slot as BannerSlot)
    ? AD_PLACEMENTS[slot as BannerSlot]
    : null;
  const term =
    Number(months) > 0
      ? `paid monthly for up to ${Number(months)} month${Number(months) > 1 ? "s" : ""}`
      : null;
  const what = [
    placement
      ? `the ${placement.name} (${placement.size.width} x ${placement.size.height})`
      : null,
    term,
  ].filter(Boolean);
  return what.length
    ? `That code is only for ${what.join(", ")}. Choose that and try again.`
    : "That code doesn't cover this banner or booking length.";
}

export async function AdvertiseContent({
  searchParams,
}: {
  searchParams: { error?: string; slot?: string; months?: string };
}) {
  const [user, currency] = [await getCurrentUser(), requestCurrency()];

  const taken = await db.banner.groupBy({
    by: ["slot"],
    where: { status: "ACTIVE", active: true },
    _count: { _all: true },
  });
  const usedBySlot = new Map(taken.map((row) => [row.slot, row._count._all]));
  // A "Book this spot" link names its placement, so we lead with that card.
  const requested = AD_SLOT_ORDER.find((slot) => slot === searchParams.slot);
  const order = requested
    ? [requested, ...AD_SLOT_ORDER.filter((slot) => slot !== requested)]
    : AD_SLOT_ORDER;

  return (
    <div className="space-y-8">
      <section className="grid items-center gap-6 rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white sm:p-8 md:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
            Advertising
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-4xl">
            Buy this spot on GoDesi
          </h1>
          <p className="mt-3 max-w-2xl text-white/90">
            Put your brand in front of people actively looking for desi
            businesses, services, events and news. Pick a size below, upload
            your banner, and track every view and click from your dashboard.
          </p>
          <ul className="mt-4 hidden flex-wrap gap-2 text-xs font-semibold sm:flex">
            <li className="rounded-full bg-white/15 px-3 py-1">
              ✓ Targeted desi audience
            </li>
            <li className="rounded-full bg-white/15 px-3 py-1">
              ✓ Pay monthly or per view
            </li>
            <li className="rounded-full bg-white/15 px-3 py-1">
              ✓ Live views &amp; clicks
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
            <Link
              href="#book"
              className="rounded-xl bg-yellow-300 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-yellow-200"
            >
              See sizes &amp; rates
            </Link>
            <Link
              href="/dashboard/ads"
              className="rounded-xl border border-white/70 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Advertiser dashboard
            </Link>
            <Link
              href="/advertise/proposal"
              className="rounded-xl border border-white/70 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              New Year&rsquo;s Eve Partnership — $500 / $2,000
            </Link>
            <Link
              href="/media-kit"
              className="rounded-xl border border-white/70 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              GoDesi flyers (media kit)
            </Link>
          </div>
        </div>
        <a
          href={BUY_THIS_SPOT_SIZES}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto hidden w-full max-w-[220px] overflow-hidden rounded-2xl bg-white shadow-lg ring-4 ring-white/30 md:block"
          title="Every banner size on one page"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BUY_THIS_SPOT_SIZES}
            alt="GoDesi banner sizes: small banner, rectangles, half page, skyscraper and leaderboards"
            width={760}
            height={808}
            className="h-auto w-full"
          />
        </a>
      </section>

      {user?.role === "ADMIN" ? (
        <Alert tone="success">
          Admin: add a banner to any spot without payment from{" "}
          <Link href="/admin/banners" className="font-semibold underline">
            the banner desk
          </Link>
          .
        </Alert>
      ) : null}

      {searchParams.error ? (
        <Alert>
          {searchParams.error === "coupon_slot"
            ? couponSlotError(searchParams.slot, searchParams.months)
            : (ERRORS[searchParams.error] ?? "Something went wrong.")}
        </Alert>
      ) : null}

      <nav
        id="placements"
        aria-label="Banner sizes"
        className="scroll-mt-24 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {order.map((slot) => {
          const placement = AD_PLACEMENTS[slot];
          return (
            <a
              key={slot}
              href={`#slot-${slot}`}
              className="flex flex-col items-center justify-between gap-1 rounded-xl border border-slate-200 bg-white p-2 text-center shadow-sm transition hover:border-indigo-400 hover:shadow-md"
            >
              {slot === "SKIN" ? (
                <TopStripPreview className="w-full" />
              ) : (
                <AdPreview
                  width={placement.size.width}
                  height={placement.size.height}
                  maxHeight={56}
                  showSize={false}
                />
              )}
              <span className="text-xs font-bold leading-tight text-slate-800">
                {placement.name}
              </span>
              <span className="text-[11px] text-slate-500">
                {placement.size.width}×{placement.size.height} ·{" "}
                <strong className="text-slate-800">
                  {formatAdPrice(placement, currency).replace(/\.00$/, "")}
                </strong>
                {slot === "WALL" ? "/brick" : "/mo"}
              </span>
            </a>
          );
        })}
      </nav>

      <PlaylistGallery
        url={GODESI_PLAYLISTS.advertise}
        owner="GoDesi"
        heading="Advertising on GoDesi — videos"
      />

      <PlaylistGallery
        url={GODESI_PLAYLISTS.eventMarketing}
        owner="GoDesi"
        heading="See How GoDesi Markets Events Organically (AI Videos + Human Touch & High Tech)"
      />

      <section
        id="book"
        className="grid scroll-mt-24 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {order.map((slot) => {
          const placement = AD_PLACEMENTS[slot];
          const running = usedBySlot.get(slot) ?? 0;

          return (
            <Card
              key={slot}
              id={`slot-${slot}`}
              className={`flex flex-col ${
                slot === requested ? "ring-2 ring-indigo-500" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{placement.name}</h2>
                  <p className="text-xs font-medium text-slate-500">
                    {placementSpec(placement)} ·{" "}
                    {running
                      ? `${running} advertiser${running > 1 ? "s" : ""} in rotation — always open`
                      : "open, no advertiser yet"}
                  </p>
                </div>
              </div>

              {slot === "SKIN" ? (
                <TopStripPreview className="mt-4" />
              ) : (
                <AdPreview
                  width={placement.size.width}
                  height={placement.size.height}
                  maxHeight={150}
                  className="mt-4"
                />
              )}

              <Link
                href={`/advertise/where/${slot.toLowerCase()}`}
                className="mt-3 text-sm font-semibold text-indigo-600 hover:underline"
              >
                See where this shows →
              </Link>

              <p className="mt-4 text-sm text-slate-600">{placement.blurb}</p>

              <ul className="mt-3 hidden space-y-1 text-sm text-slate-600 sm:block">
                {placement.highlights.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <p className="text-2xl font-bold">
                  {formatAdPrice(placement, currency)}
                  <span className="text-sm font-medium text-slate-500">
                    {" "}
                    {slot === "WALL" ? "/ brick" : "/ month"}
                  </span>
                </p>
                {slot === "WALL" ? (
                  <p className="text-xs text-slate-500">
                    one-time — the brick stays yours
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    or about {formatCpm(placement, currency)} per 1,000
                    impressions
                  </p>
                )}
              </div>

              {slot === "WALL" ? (
                <LinkButton href="/walloffame" className="mt-4 w-full">
                  🧱 Pick your bricks on the wall →
                </LinkButton>
              ) : user ? (
                <AdBookingForm
                  slot={slot}
                  durations={AD_DURATIONS.map((months) => {
                    const discount = durationDiscount(months);
                    return {
                      value: months,
                      label: `${months} month${months > 1 ? "s" : ""} — ${formatAdPrice(
                        placement,
                        currency,
                        months,
                      )}${discount ? ` (save ${Math.round(discount * 100)}%)` : ""}`,
                    };
                  })}
                  packs={AD_IMPRESSION_PACKS.map((impressions) => {
                    const discount = packDiscount(impressions);
                    return {
                      value: impressions,
                      label: `${impressions.toLocaleString()} views — ${formatAdImpressionPrice(
                        placement,
                        currency,
                        impressions,
                      )}${discount ? ` (save ${Math.round(discount * 100)}%)` : ""}`,
                    };
                  })}
                />
              ) : (
                <LinkButton
                  href={`/login?next=${encodeURIComponent("/advertise")}`}
                  className="mt-4 w-full"
                >
                  Sign in to buy
                </LinkButton>
              )}
            </Card>
          );
        })}
      </section>

      <AdPriceMap currency={currency} />

      <WallPromo />

      <Card id="how-booking-works">
        <h2 className="text-lg font-bold">
          Two ways to book — and how rotation works
        </h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-sm font-bold">Monthly</p>
            <p className="mt-1 text-sm text-slate-600">
              Your banner runs for the months you book, from the day we approve
              it. Book now to hold next month, and longer bookings are
              discounted.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-sm font-bold">Pay per views</p>
            <p className="mt-1 text-sm text-slate-600">
              Buy a pack of views instead of a date range. Your banner retires
              itself the moment the last purchased view is delivered — you never
              pay for more.
            </p>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Every spot is shared. When several advertisers book the same placement
          their banners <strong>rotate</strong>: each page view shows one of
          them, weighted so everyone gets a fair share of the views they paid
          for. That means a spot that already shows an ad is still bookable —
          you simply join the rotation.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Every view and click is counted. Watch them live in{" "}
          <Link href="/dashboard/ads" className="font-semibold text-indigo-600">
            your dashboard → my ads
          </Link>
          , with impressions, clicks and CTR for each banner you run.
        </p>
      </Card>

      <AdCostComparison />

      <Card id="text-links">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">
              Text links &amp; resource links
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              No artwork needed. Your title sits in the &ldquo;Recommended
              links&rdquo; box on category pages, business cards and property
              listings, labelled as sponsored, and retires itself once your
              purchased views are delivered.
            </p>
          </div>
          <LinkButton href="/resources/new">Advertise a link</LinkButton>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {RESOURCE_PACKS.map((pack) => (
            <div key={pack} className="rounded-xl bg-slate-50 p-3">
              <p className="text-sm font-bold">{pack.toLocaleString()} views</p>
              <p className="text-xl font-black text-slate-900">
                {formatResourcePrice(currency, pack)}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-sm text-slate-600">
          {currency === "INR" ? "₹" : "$"}
          {RESOURCE_CPM[currency].toLocaleString()} per 1,000 views · clicks and
          views tracked · category targeted.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Need your banner designed?</h2>
        <p className="mt-1 text-sm text-slate-600">
          You do not need a designer. Copy the prompt below into ChatGPT, fill
          in your details, download the image and upload it in your advertiser
          dashboard.
        </p>
        <div className="mt-3">
          <DesignHelp size={AD_PLACEMENTS.SIDEBAR.size} />
        </div>
        <p className="mt-2 text-sm">
          <Link
            href="/advertise/design"
            className="font-semibold text-indigo-600"
          >
            Prompts for every banner size, and where to upload →
          </Link>
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">
          Your logo on flags, stickers and more
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          The GoDesi Marketing Shop puts your logo and GoDesi QR code on flags,
          car stickers, keychains, business cards and review stands. We design
          each one and ship it to you.
        </p>
        <p className="mt-2 text-sm">
          <Link
            href="/marketing-shop"
            className="font-semibold text-indigo-600"
          >
            Open the Marketing Shop →
          </Link>
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">How it works</h2>
        <ol className="mt-2 space-y-2 text-sm text-slate-600">
          <li>
            <strong>1. Book a slot.</strong> Pay monthly, or buy a pack of views
            and only pay for the impressions you get. Bigger bookings are
            discounted.
          </li>
          <li>
            <strong>2. Upload your creative.</strong> Add your banner image and
            destination URL in the advertiser dashboard.
          </li>
          <li>
            <strong>3. We approve it.</strong> Our team checks the creative,
            assigns your slot and switches it live — usually within a day.
          </li>
          <li>
            <strong>4. Track performance.</strong> Impressions, clicks, CTR and
            days or views remaining are updated live in your dashboard. Banners
            sharing a slot rotate on every page view, and a views pack retires
            itself once it is fully delivered.
          </li>
        </ol>
        <p className="mt-3 text-xs text-slate-500">
          Ads must follow our{" "}
          <Link href="/terms" className="text-indigo-600 underline">
            terms
          </Link>
          . We do not accept adult, gambling or misleading financial creatives.
        </p>
      </Card>
    </div>
  );
}
