import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { marketingShopMember } from "@/lib/marketingShopMember";
import {
  MARKETING_CATEGORIES,
  MARKETING_SHOP_ORDER_FOR,
  type MarketingCategory,
  type MarketingShopOrderFor,
  EBOOK_BONUS_STEP_USD,
} from "@/lib/marketingShop";
import { MarketingShopOrderForm } from "@/components/MarketingShopOrderForm";
import { COURSES } from "@/lib/courses";

export const metadata: Metadata = {
  title: "GoDesi Marketing Shop: custom flags, car stickers, banners, flyers & logo gifts",
  description:
    "Custom marketing items designed with your logo and GoDesi QR code and shipped to you: flags, car stickers, banners, flyers, QR stickers, QR keychains, pens and review stands.",
  alternates: { canonical: `${siteUrl()}/marketing-shop` },
};

const ERRORS: Record<string, string> = {
  items: "Add at least one item to your order.",
  email: "Your GoDesi account needs a valid email so we can send your design preview.",
  artwork: "Tell us the design or details for each item: text to print, logo, photo or colours.",
  returns: "Please confirm you understand custom-made items can't be returned.",
  coupon: "That coupon code can't be used: it may be mistyped, expired, already used on your account, or not for the Marketing Shop.",
  couponMin: "That coupon is worth more than this order. Add another item to use it.",
  checkout: "Card checkout is not available right now. Call or WhatsApp Anil at (732) 983-7958 to order.",
};

export default async function MarketingShopPage({
  searchParams,
}: {
  searchParams: { for?: string; cat?: string; paid?: string; requested?: string; error?: string; coupon?: string };
}) {
  const orderFor: MarketingShopOrderFor =
    searchParams.for && searchParams.for in MARKETING_SHOP_ORDER_FOR
      ? (searchParams.for as MarketingShopOrderFor)
      : "shop";
  const category = MARKETING_CATEGORIES.find((c) => c.id === searchParams.cat)?.id as
    | MarketingCategory
    | undefined;
  const user = await getCurrentUser();
  const member = user ? await marketingShopMember(user) : null;
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-600 px-5 py-8 text-white sm:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-white/80">GoDesi Marketing Shop</p>
        <p className="mt-3 inline-block rounded-full bg-yellow-300 px-3 py-1 text-sm font-black text-indigo-950">
          👑 Do you know? GoDesi is the Marketing King: all your marketing in one place
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Your logo on flags, stickers, flyers & more</h1>
        <p className="mt-3 max-w-2xl text-white/90">
          Pick your items. We design each one with your logo and your GoDesi QR code, so people who
          scan it land on your GoDesi page and website, then we ship it to your door.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
          <li className="rounded-full bg-white/20 px-3 py-1">Design included</li>
          <li className="rounded-full bg-white/20 px-3 py-1">GoDesi QR on every item</li>
          <li className="rounded-full bg-white/20 px-3 py-1">Shipped to your address</li>
        </ul>
      </section>

      <section className="flex flex-wrap items-center gap-4 rounded-3xl border border-amber-300 bg-slate-900 px-5 py-5 text-white sm:px-8">
        <p className="text-3xl" aria-hidden>🎁</p>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">Free bonus with every order</p>
          <p className="mt-1 text-lg font-black">
            Get GoDesi course ebooks free, worth what you spend: 1 ebook for every ${EBOOK_BONUS_STEP_USD}
          </p>
          <p className="mt-1 text-sm text-white/80">
            Spend $50 and pick 5 of our {COURSES.length} courses on marketing, affiliate income, YouTube, TikTok,
            real estate and more. Each is a $99 course with a downloadable PDF ebook. Your codes come by email after payment.
          </p>
        </div>
        <a href="/course" className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 hover:bg-amber-300">
          See the courses
        </a>
      </section>

      {searchParams.paid ? (
        <p className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
          Thank you, your order is in. Check your email and reply with your logo; we&apos;ll send a design preview before we ship. Your free course ebook codes are in that email too.
        </p>
      ) : null}
      {searchParams.requested ? (
        <p className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
          Thank you, we got your order request. We&apos;ll contact you to take payment and your shipping address.
        </p>
      ) : null}
      {searchParams.error && ERRORS[searchParams.error] ? (
        <p className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm font-semibold text-rose-900">
          {ERRORS[searchParams.error]}
        </p>
      ) : null}

      <MarketingShopOrderForm
        orderFor={orderFor}
        category={category}
        member={member}
        courseCount={COURSES.length}
        coupon={(searchParams.coupon ?? "").slice(0, 40)}
      />
    </div>
  );
}
