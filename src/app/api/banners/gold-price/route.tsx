import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { goldPriceForBusiness } from "@/lib/deals";
import { siteUrl } from "@/lib/format";
import { formatGoldPrice, goldRateLabel } from "@/lib/goldPrice";
import { effectivePlan } from "@/lib/plans";

const SIZES = { "600x500": [600, 500], "728x90": [728, 90], "320x100": [320, 100] } as const;
type Size = keyof typeof SIZES;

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
  // A 1 oz bar seen from the front: trapezoid face, bevelled top, stamped border.
  const barSvg = (w: number, h: number) => {
    const inset = Math.round(w * 0.07);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff4cc"/><stop offset="0.45" stop-color="#f5c451"/><stop offset="1" stop-color="#b8801a"/>
        </linearGradient>
        <linearGradient id="t" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#e0a93a"/><stop offset="0.5" stop-color="#fff8dc"/><stop offset="1" stop-color="#e0a93a"/>
        </linearGradient>
      </defs>
      <polygon points="${inset},0 ${w - inset},0 ${w},${h} 0,${h}" fill="url(#g)" stroke="#8a5a10" stroke-width="3"/>
      <polygon points="${inset},0 ${w - inset},0 ${w - inset * 1.35},${h * 0.14} ${inset * 1.35},${h * 0.14}" fill="url(#t)" opacity="0.85"/>
      <polygon points="${inset * 1.5},${h * 0.2} ${w - inset * 1.5},${h * 0.2} ${w - inset * 0.55},${h * 0.9} ${inset * 0.55},${h * 0.9}" fill="none" stroke="#8a5a10" stroke-opacity="0.45" stroke-width="2"/>
    </svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  };
  const bar = (fontSize: number, w: number, h: number) => (
    <div style={{ display: "flex", position: "relative", width: w, height: h }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={barSvg(w, h)} alt="" width={w} height={h} style={{ position: "absolute", top: 0, left: 0 }} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: w,
          height: h,
          paddingTop: Math.round(h * 0.1),
          color: "#3b1d00",
        }}
      >
        <div style={{ display: "flex", fontSize: Math.max(8, Math.round(fontSize * 0.3)), fontWeight: 800, letterSpacing: 2 }}>
          1 OZ · FINE GOLD 999.9
        </div>
        <div style={{ display: "flex", fontSize: price ? fontSize : Math.round(fontSize * 0.55), fontWeight: 900 }}>
          {priceText}
        </div>
        {price && h >= 60 ? (
          <div style={{ display: "flex", fontSize: Math.max(8, Math.round(fontSize * 0.26)), fontWeight: 700, letterSpacing: 1 }}>
            {rateLabel.toUpperCase()}
          </div>
        ) : null}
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
        <div style={{ display: "flex", marginTop: 18 }}>{bar(60, 430, 150)}</div>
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
        {bar(30, 250, 76)}
        {qrImg(72)}
      </div>
    );
  } else {
    body = (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "0 8px" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ display: "flex", fontSize: 15, fontWeight: 900 }}>{business.name}</div>
          <div style={{ display: "flex", marginTop: 3 }}>{bar(22, 180, 52)}</div>
          <div style={{ display: "flex", fontSize: 10, color: "#fde7b0", marginTop: 3 }}>
            {price && rateLabel !== "Today's rate" ? `${rateLabel} · call to confirm` : "Buy gold today · scan for price"}
          </div>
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
