"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import {
  MARKETING_PRODUCTS,
  MARKETING_SHOP_ORDER_FOR,
  type MarketingShopOrderFor,
} from "@/lib/marketingShop";
import { designKey, encodeCart, requestMarketingShopOrder } from "@/lib/marketingShopOrders";
import { marketingShopMember } from "@/lib/marketingShopMember";
import { getStripe, stripeEnabled } from "@/lib/stripe";
import { checkCoupon, couponMetadata, normalizeCouponCode } from "@/lib/coupons";

const MAX_QTY = 50;

function field(formData: FormData, name: string, max: number) {
  return String(formData.get(name) ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

export async function startMarketingShopCheckout(formData: FormData) {
  const back = `${siteUrl()}/marketing-shop`;
  const user = await getCurrentUser();
  if (!user) {
    const forRaw = field(formData, "orderFor", 20);
    const query = forRaw in MARKETING_SHOP_ORDER_FOR && forRaw !== "shop" ? `?for=${forRaw}` : "";
    redirect(`/login?next=${encodeURIComponent(`/marketing-shop${query}#order`)}`);
  }
  const member = await marketingShopMember(user);
  const items = MARKETING_PRODUCTS.flatMap((product) => {
    const qty = Math.floor(Number(formData.get(`qty-${product.id}`) ?? 0));
    return Number.isFinite(qty) && qty > 0 ? [{ product, qty: Math.min(qty, MAX_QTY) }] : [];
  });
  const email = member.email;
  if (!items.length) redirect(`${back}?error=items#order`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`${back}?error=email#order`);
  const designs = Object.fromEntries(
    items.map(({ product }) => [designKey(product.id), field(formData, designKey(product.id), 300)]),
  );
  if (Object.values(designs).some((d) => !d)) redirect(`${back}?error=artwork#order`);
  if (formData.get("noReturns") !== "on") redirect(`${back}?error=returns#order`);
  const orderForRaw = field(formData, "orderFor", 20);
  const orderFor: MarketingShopOrderFor =
    orderForRaw in MARKETING_SHOP_ORDER_FOR ? (orderForRaw as MarketingShopOrderFor) : "shop";
  const metadata = {
    kind: "marketing-shop",
    items: encodeCart(items.map(({ product, qty }) => ({ id: product.id, qty }))),
    userId: user.id,
    name: field(formData, "name", 100) || member.name,
    business: field(formData, "business", 120),
    phone: field(formData, "phone", 40),
    page: member.qrUrl,
    website: field(formData, "website", 200),
    orderFor,
    notes: field(formData, "notes", 450),
    noReturns: "agreed",
    ...designs,
  };
  const cart = items.map(({ product, qty }) => ({ id: product.id, qty }));
  const totalMinor = items.reduce((sum, { product, qty }) => sum + Math.round(product.priceUsd * 100) * qty, 0);

  const code = normalizeCouponCode(field(formData, "coupon", 40));
  let discountMinor = 0;
  let coupon: Awaited<ReturnType<typeof checkCoupon>> | null = null;
  if (code) {
    coupon = await checkCoupon({ code, scope: "SHOP", userId: user.id, subtotalMinor: totalMinor, currency: "USD" });
    if (!coupon.ok) redirect(`${back}?error=coupon&coupon=${encodeURIComponent(code)}#order`);
    // Stripe needs a charge of at least $1, so a code can't make the order free.
    discountMinor = Math.min(coupon.discountMinor, totalMinor - 100);
    if (discountMinor <= 0) redirect(`${back}?error=couponMin&coupon=${encodeURIComponent(code)}#order`);
  }

  if (!stripeEnabled() || !process.env.STRIPE_WEBHOOK_SECRET) {
    const sent = await requestMarketingShopOrder({
      ...metadata,
      notes: discountMinor ? `${metadata.notes} [Coupon ${code}: $${(discountMinor / 100).toFixed(2)} off]`.trim() : metadata.notes,
      items: cart,
      email,
      designs,
    });
    redirect(sent ? `${back}?requested=1` : `${back}?error=checkout#order`);
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: email,
    payment_method_types: ["card"],
    ...(items.every(({ product }) => product.digital)
      ? {}
      : { shipping_address_collection: { allowed_countries: ["US"] as const } }),
    metadata: {
      ...metadata,
      ...(coupon?.ok ? { ...couponMetadata(coupon.coupon, discountMinor), couponCode: coupon.coupon.code } : {}),
    },
    payment_intent_data: { metadata: { kind: metadata.kind, items: metadata.items } },
    // A coupon prices the order as one line, the same way website checkout applies its codes.
    line_items: discountMinor
      ? [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: totalMinor - discountMinor,
              product_data: {
                name: "GoDesi Marketing Shop order — designed with your logo + GoDesi QR",
                description: `${items.map(({ product, qty }) => `${qty} × ${product.name}`).join(", ")}. Includes your ${code} discount of $${(discountMinor / 100).toFixed(2)}.`.slice(0, 500),
              },
            },
          },
        ]
      : items.map(({ product, qty }) => ({
          quantity: qty,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(product.priceUsd * 100),
            product_data: {
              name: `${product.name} — designed with your logo + GoDesi QR`,
              description: product.blurb,
            },
          },
        })),
    success_url: `${back}?paid=1`,
    cancel_url: `${back}#order`,
  });
  redirect(session.url ?? back);
}
