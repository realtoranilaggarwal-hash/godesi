import Link from "next/link";
import {
  DIGITAL_CATEGORIES,
  isDigitalCategory,
  isScamProneCategory,
} from "@/lib/listings";

const SELL_HREF = "/listings/new?kind=MARKETPLACE";

/** Buy & sell pitch for digital goods: domains, downloads, NFTs, tickets, gift cards. */
export function DigitalSellBanner({ category }: { category?: string }) {
  return (
    <div className="space-y-3">
      <section className="rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-50 via-fuchsia-50 to-amber-50 p-5">
        <h2 className="text-lg font-black text-violet-950">
          💫 Sell your digital stuff on GoDesi: good digital karma
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-700">
          A domain you never used, a template or ebook you made, an NFT, a
          ticket you can&apos;t use or a gift card you won&apos;t spend: pass
          it on to someone in the community who will. Post a screenshot or
          photo from your phone or Google Photos, pick a digital category and
          type <strong>Online</strong> as the city. Free to post.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DIGITAL_CATEGORIES.map((item) => (
            <Link
              key={item.slug}
              href={`/marketplace?category=${item.slug}`}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                category === item.slug
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-violet-200 bg-white text-violet-900 hover:border-violet-400"
              }`}
            >
              {item.icon} {item.name}
            </Link>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link
            href={
              isDigitalCategory(category)
                ? `${SELL_HREF}&category=${category}`
                : SELL_HREF
            }
            className="rounded-xl bg-violet-600 px-4 py-2 font-bold text-white hover:bg-violet-700"
          >
            Sell something digital
          </Link>
          <Link href="/coupons/sell" className="font-semibold text-violet-800 hover:underline">
            Coupon codes →
          </Link>
          <Link href="/gigs" className="font-semibold text-violet-800 hover:underline">
            Sell a service (Gigs) →
          </Link>
          <Link href="/sell-courses" className="font-semibold text-violet-800 hover:underline">
            Sell a course →
          </Link>
        </div>
      </section>
      {isDigitalCategory(category) ? <DigitalSafetyNote categorySlug={category} /> : null}
    </div>
  );
}

/** GoDesi never holds the money, so digital buyers need a protected way to pay. */
export function DigitalSafetyNote({ categorySlug }: { categorySlug?: string | null }) {
  const scamProne = isScamProneCategory(categorySlug);
  return (
    <section
      className={`rounded-2xl border p-4 text-sm ${
        scamProne
          ? "border-red-300 bg-red-50 text-red-950"
          : "border-amber-300 bg-amber-50 text-amber-950"
      }`}
    >
      <h2 className="font-bold">
        {scamProne ? "⚠️ Gift cards and resold tickets: read before you pay" : "🔒 Buying something digital safely"}
      </h2>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        <li>
          GoDesi doesn&apos;t hold the money. Pay with PayPal Goods &amp;
          Services or a card, never Zelle, wire, crypto or gift cards.
        </li>
        <li>For domains and websites, use Escrow.com so the money is released only after the transfer.</li>
        {scamProne ? (
          <>
            <li>Ask the seller to show the balance or the ticket in the official app on a video call.</li>
            <li>Check the event allows resale. Buy GoDesi event tickets only on GoDesi.</li>
            <li>Gift cards with the code already used are the most common scam. If the price is too good, walk away.</li>
          </>
        ) : (
          <li>Get the files, codes or wallet transfer confirmed before you leave a review.</li>
        )}
      </ul>
    </section>
  );
}

/** Shop-page box pointing members at every way to sell on GoDesi. */
export function SellOnGoDesi() {
  const links = [
    { href: SELL_HREF, icon: "🛍️", label: "Buy & sell", note: "Items, from jewellery to furniture" },
    { href: "/marketplace?category=buy-sell-domains-and-websites", icon: "💫", label: "Digital goods", note: "Domains, downloads, NFTs, tickets, gift cards" },
    { href: "/coupons/sell", icon: "🏷️", label: "Coupons", note: "Sell or share a discount code" },
    { href: "/gigs", icon: "🧑‍💻", label: "Gigs", note: "Small jobs from $5 to $100" },
    { href: "/sell-courses", icon: "🎓", label: "Courses", note: "Keep 90% of every sale" },
  ];
  return (
    <section className="rounded-3xl border border-violet-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 p-5">
      <h2 className="text-lg font-black text-violet-950">💰 Sell on GoDesi, free</h2>
      <p className="mt-1 text-sm text-slate-700">
        Got something to sell? Things, digital stuff, coupons, your skills or a
        course: list it where the desi community shops.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="rounded-2xl border border-violet-200 bg-white p-3 hover:border-violet-400"
          >
            <p className="text-sm font-bold text-violet-950">
              {link.icon} {link.label}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">{link.note}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
