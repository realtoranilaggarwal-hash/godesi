import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { goldPriceForBusiness } from "@/lib/deals";
import { siteUrl } from "@/lib/format";
import { formatGoldPrice, goldRateLabel } from "@/lib/goldPrice";
import { effectivePlan } from "@/lib/plans";

const SIZES = { "600x500": [600, 500], "728x90": [728, 90], "320x100": [320, 100] } as const;
type Size = keyof typeof SIZES;

const GOLD = "linear-gradient(180deg, #fff1c4 0%, #f5c451 50%, #c8901f 100%)";
const BG = "linear-gradient(135deg, #2a0508 0%, #6e1018 55%, #3a070c 100%)";

/**
 * A jeweler's banner with today's 1 oz gold price (typed by the shop on GoDesi)
 * and a QR to their GoDesi page: ?business=<slug>&size=600x500|728x90|320x100.
 */
export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const slug = search.get("business")?.trim() ?? "";
  const size: Size = (search.get("size") ?? "") in SIZES ? (search.get("size") as Size) : "600x500";
  const [width, height] = SIZES[size];

  const business = slug
    ? await db.business.findFirst({
        where: { status: "APPROVED", OR: [{ slug }, { previousSlugs: { has: slug } }] },
        select: {
          name: true,
          slug: true,
          phone: true,
          hideContact: true,
          owner: { select: { plan: true, planExpiresAt: true } },
        },
      })
    : null;
  if (!business) return new Response("Business not found", { status: 404 });

  const price = await goldPriceForBusiness(business.slug);
  const updatedAt = price?.updatedAt ? new Date(price.updatedAt) : null;
  const priceText = price ? formatGoldPrice(price.priceCents) : "Call for today's rate";
  const rateLabel = price ? goldRateLabel(updatedAt) : "Today's rate";
  const headline = !price || rateLabel === "Today's rate" ? "TODAY'S GOLD PRICE" : "GOLD PRICE";
  const qr = await QRCode.toDataURL(`${siteUrl()}/business/${business.slug}`, { width: 300, margin: 1 });
  // Same rule as the business page: only paid owners who haven't hidden contact show their phone.
  const showPhone = Boolean(business.owner && effectivePlan(business.owner) !== "FREE" && !business.hideContact);
  const digits = (showPhone ? (business.phone ?? "") : "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const phone =
    digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : showPhone ? (business.phone ?? "") : "";

  const qrImg = (px: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={qr} alt="" width={px} height={px} style={{ borderRadius: 6, border: "3px solid #f5c451" }} />
  );
  const bar = (fontSize: number, pad: string) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: GOLD,
        color: "#3b1d00",
        borderRadius: 8,
        padding: pad,
      }}
    >
      <div style={{ display: "flex", fontSize: Math.round(fontSize * 0.32), fontWeight: 800, letterSpacing: 2 }}>
        1 OZ GOLD BAR · {rateLabel.toUpperCase()}
      </div>
      <div style={{ display: "flex", fontSize: price ? fontSize : Math.round(fontSize * 0.6), fontWeight: 900 }}>
        {priceText}
      </div>
    </div>
  );

  let body;
  if (size === "600x500") {
    body = (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: 28 }}>
        <div style={{ display: "flex", fontSize: 22, fontWeight: 800, color: "#f5c451", letterSpacing: 4 }}>
          {headline}
        </div>
        <div style={{ display: "flex", fontSize: 50, fontWeight: 900, marginTop: 6, textAlign: "center" }}>
          {business.name}
        </div>
        <div style={{ display: "flex", marginTop: 18 }}>{bar(64, "14px 34px")}</div>
        <div style={{ display: "flex", fontSize: 20, marginTop: 14, color: "#fde7b0" }}>
          Buy gold today · price changes daily
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 20 }}>
          {qrImg(118)}
          <div style={{ display: "flex", flexDirection: "column", fontSize: 22, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Scan for today&apos;s price</div>
            {phone ? <div style={{ display: "flex", color: "#f5c451", marginTop: 6 }}>Call {phone}</div> : null}
            <div style={{ display: "flex", fontSize: 18, color: "#fde7b0", marginTop: 6 }}>GoDesi.com</div>
          </div>
        </div>
      </div>
    );
  } else if (size === "728x90") {
    body = (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "0 14px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 13, fontWeight: 800, color: "#f5c451", letterSpacing: 2 }}>
            {headline}
          </div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 900 }}>{business.name}</div>
          {phone ? <div style={{ display: "flex", fontSize: 13, color: "#fde7b0" }}>Call {phone} · GoDesi.com</div> : null}
        </div>
        {bar(34, "4px 16px")}
        {qrImg(72)}
      </div>
    );
  } else {
    body = (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "0 8px" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ display: "flex", fontSize: 15, fontWeight: 900 }}>{business.name}</div>
          <div style={{ display: "flex", marginTop: 3 }}>{bar(26, "2px 10px")}</div>
          <div style={{ display: "flex", fontSize: 10, color: "#fde7b0", marginTop: 3 }}>Buy gold today · scan for price</div>
        </div>
        {qrImg(78)}
      </div>
    );
  }

  return new ImageResponse(
    <div
      style={{
        width,
        height,
        display: "flex",
        background: BG,
        color: "#ffffff",
        fontFamily: "sans-serif",
        border: `${size === "600x500" ? 8 : 3}px solid #d4a52c`,
      }}
    >
      {body}
    </div>,
    {
      width,
      height,
      headers: { "cache-control": "public, s-maxage=600, stale-while-revalidate=3600" },
    },
  );
}
