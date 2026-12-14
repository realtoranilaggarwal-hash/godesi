import Link from "next/link";
import { NYE_2027_EVENT_SLUG } from "@/lib/nyeSponsorLevels";
import { NYE_DRESSES_PATH } from "@/lib/nyeDresses";

const NYE_2027_SLUGS = [NYE_2027_EVENT_SLUG, "singles-new-years-eve-party-2027-nj"];
const VENUE_NAME = "Royal Albert Palace";
const VENUE_ADDRESS = "1050 King Georges Post Rd, Fords, NJ 08863";

export const OUTFITS_URL = "https://www.amazon.com/s?k=indian+party+wear+outfit&tag=godesi03-20";
/** GoDesi's Amazon Influencer storefront collage of NYE party supplies. Keep the full URL and tag intact. */
export const NYE_AMAZON_STORE_URL =
  "https://www.amazon.com/shop/influencer-bab9b509/photo/amzn1.shoppablemedia.v1.collage.417a5d93-abdf-48ab-adfb-b4776c8451ce?ref_=aip_sf_photo_spv_ofs_mixed_m_pspvrd&tag=anilaggarwal-20&originMarketplaceId=ATVPDKIKX0DER";
export const UBER_URL = `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff%5Bformatted_address%5D=${encodeURIComponent(VENUE_ADDRESS)}&dropoff%5Bnickname%5D=${encodeURIComponent(VENUE_NAME)}`;

export const UBER_INVITE_CODE = "1p4f8p2heffp";
export const UBER_INVITE_URL = `https://referrals.uber.com/refer?id=${UBER_INVITE_CODE}`;

export const NYE_WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/BmuEFJUZfUw0VkM2e69I4Y";

export function isNye2027(slug: string) {
  return NYE_2027_SLUGS.includes(slug);
}

/** Outfit, ride and Connect links shown with the NYE 2027 ticket form. */
export function NyeExtras() {
  const check = (
    <span
      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-amber-400 bg-amber-100 text-xs font-bold text-amber-800"
      aria-hidden
    >
      ✓
    </span>
  );
  return (
    <details
      id="dont-forget"
      className="group scroll-mt-44 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-slate-700"
    >
      <summary className="cursor-pointer font-bold text-slate-900">
        <span className="inline-flex items-center gap-2">
          <span>🎒 Don&apos;t forget — make a night of it</span>
          <span className="shrink-0 rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold text-amber-900">
            Checklist
          </span>
        </span>
      </summary>
      <div className="mt-3 space-y-3 border-t border-amber-200/80 pt-3">
        <ul className="space-y-2">
        <li className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-white/80 px-3 py-2">
          {check}
          <span className="min-w-0">
            👗{" "}
            <a
              href={OUTFITS_URL}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="font-semibold underline"
            >
              Party outfits — Indian &amp; western party wear on Amazon ↗
            </a>{" "}
            or{" "}
            <Link href={NYE_DRESSES_PATH} className="font-semibold underline">
              New Year&apos;s Eve dresses under $50
            </Link>
          </span>
        </li>
        <li className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-white/80 px-3 py-2">
          {check}
          <span className="min-w-0">
            🎉{" "}
            <a
              href={NYE_AMAZON_STORE_URL}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="font-semibold underline"
            >
              GoDesi Store on Amazon — party kits, 2027 glasses, hats and decorations ↗
            </a>
          </span>
        </li>
        <li className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-white/80 px-3 py-2">
          {check}
          <span className="min-w-0">
            🚗{" "}
            <a
              href={UBER_URL}
              target="_blank"
              rel="noopener"
              className="font-semibold underline"
            >
              Book an Uber to {VENUE_NAME} ↗
            </a>
            . New to Uber? Use{" "}
            <a
              href={UBER_INVITE_URL}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="font-semibold underline"
            >
              invite code {UBER_INVITE_CODE} ↗
            </a>{" "}
            for 50% off your first 2 trips (up to $10 each).
          </span>
        </li>
        <li className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/90 px-3 py-2 font-semibold text-red-700">
          <span
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-red-300 bg-red-100 text-xs font-bold text-red-700"
            aria-hidden
          >
            !
          </span>
          <span className="min-w-0">
            ⚠️ Please don&apos;t drink and drive. Ride with Uber or pick a designated driver.
          </span>
        </li>
        <li className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-white/80 px-3 py-2">
          {check}
          <span className="min-w-0">
            💞 Looking for a partner? Make a free{" "}
            <Link
              href="/connect/new#my-profile"
              className="font-semibold underline"
            >
              GoDesi Connect profile
            </Link>
            ; singles 21+ can turn on &ldquo;Open to dating&rdquo;.
          </span>
        </li>
      </ul>
        <p className="text-xs text-slate-500">
          As an Amazon Associate GoDesi earns from qualifying purchases.
        </p>
      </div>
    </details>
  );
}

/** Invite to the NYE guests' WhatsApp group, shown on the NYE 2027 event pages. */
export function NyeWhatsAppGroup() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="min-w-0">
        <p className="font-bold text-slate-900">💬 Join the NYE party WhatsApp group</p>
        <p className="text-sm text-slate-600">
          Ask questions, find people to go with, and get line-up, parking and ticket updates first.
        </p>
      </div>
      <a
        href={NYE_WHATSAPP_GROUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1eb457]"
      >
        Join on WhatsApp ↗
      </a>
    </section>
  );
}
