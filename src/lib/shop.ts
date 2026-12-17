/**
 * Curated shelves for /shop. Each shelf is a search on the store rather than
 * copied product listings, so prices and photos always come from the store.
 */
export const SHOP_SHELVES = [
  {
    key: "diwali",
    icon: "🪔",
    title: "Diwali & festival decor",
    blurb: "Diyas, torans, string lights, rangoli and gift boxes.",
    query: "diwali decorations diya toran",
  },
  {
    key: "puja",
    icon: "🕉️",
    title: "Puja essentials",
    blurb: "Thali sets, agarbatti, kalash, idols and havan samagri.",
    query: "puja thali set agarbatti",
  },
  {
    key: "kitchen",
    icon: "🍛",
    title: "Indian kitchen",
    blurb: "Pressure cookers, tawa, masala dabba, idli and dosa makers.",
    query: "indian kitchen pressure cooker masala dabba tawa",
  },
  {
    key: "ethnic",
    icon: "🥻",
    title: "Ethnic wear",
    blurb: "Sarees, kurtas, lehengas and sherwanis for every function.",
    query: "indian ethnic wear saree kurta lehenga",
  },
  {
    key: "wedding",
    icon: "💍",
    title: "Wedding & shaadi",
    blurb: "Mehndi favours, haldi decor, return gifts and jewellery boxes.",
    query: "indian wedding mehndi haldi decor favors",
  },
  {
    key: "holi",
    icon: "🎨",
    title: "Holi & Navratri",
    blurb: "Organic gulal, dandiya sticks, chaniya choli and garba wear.",
    query: "holi colors dandiya sticks navratri",
  },
  {
    key: "music",
    icon: "🎤",
    title: "Karaoke & music",
    blurb: "Karaoke mics, party speakers, harmonium and tabla.",
    query: "karaoke microphone party speaker harmonium",
  },
  {
    key: "books",
    icon: "📚",
    title: "Kids, books & languages",
    blurb: "Hindi, Gujarati and Tamil learning books, Amar Chitra Katha.",
    query: "hindi learning books kids amar chitra katha",
  },
  {
    key: "party",
    icon: "🎉",
    title: "Party & New Year",
    blurb: "Balloons, LED lights, photo props, banners and party favours.",
    query: "new year party decorations balloons led lights",
  },
  {
    key: "auto",
    icon: "🚗",
    title: "Auto & motorcycle",
    blurb: "Car and bike accessories, phone mounts, LED lights and tools.",
    query: "car accessories motorcycle phone mount led",
  },
  {
    key: "home",
    icon: "🏠",
    title: "Home decor",
    blurb: "Wall art, cushions, fairy lights, rugs and kitchen decor.",
    query: "home decor wall art fairy lights",
  },
] as const;

export type ShopShelf = (typeof SHOP_SHELVES)[number];

/** Anil's curated Amazon Influencer storefront. Keep the full URL and tag intact. */
export const AMAZON_INFLUENCER_URL =
  "https://www.amazon.com/shop/influencer-bab9b509/photo/amzn1.shoppablemedia.v1.collage.3f55c0f1-7c0d-4396-9960-e0c967f1a93f?ref_=aip_sf_photo_spv_ons_cur_d&tag=anilaggarwal-20&originMarketplaceId=ATVPDKIKX0DER";

/** GoDesi Store list of discreet earbuds, for listening to radio at work. */
export const DISCREET_EARBUDS_URL = "https://amzn.to/3W9oLzW";

export const EFAX_AFFILIATE_URL =
  "https://www.dpbolvw.net/click-100712969-15560583";
export const EFAX_TRACKING_PIXEL =
  "https://www.tqlkg.com/image-100712969-15560583";
export const TURBOTAX_AFFILIATE_URL =
  "https://www.kqzyfj.com/click-100712969-17206111";
export const TURBOTAX_TRACKING_PIXEL =
  "https://www.ftjcfx.com/image-100712969-17206111";

/** Myntra (India) CJ link to Fable Street: 10% off up to ₹170 on cart value. */
export const MYNTRA_AFFILIATE_URL =
  "https://www.kqzyfj.com/click-101917857-17367354";
export const MYNTRA_TRACKING_PIXEL =
  "https://www.tqlkg.com/image-101917857-17367354";

/** The Ayurveda Experience CJ link: build-your-own travel kit, any 5 minis for $39. */
export const AYURVEDA_EXPERIENCE_URL =
  "https://www.anrdoezrs.net/click-101917857-17173896";
export const AYURVEDA_EXPERIENCE_PIXEL =
  "https://www.lduhtrp.net/image-101917857-17173896";

/** AliExpress CJ links. Keep the URLs exactly as CJ issued them. */
export const ALIEXPRESS_AFFILIATE_URL =
  "https://www.kqzyfj.com/click-100494444-17242121";
export const ALIEXPRESS_BANNER_URL =
  "https://www.ftjcfx.com/image-100494444-17242121";
export const ALIEXPRESS_WIDE_URL =
  "https://www.jdoqocy.com/click-100494444-17242131";
export const ALIEXPRESS_WIDE_BANNER_URL =
  "https://www.lduhtrp.net/image-100494444-17242131";
/** Copies of the CJ banners served from godesi.com, so ad blockers don't break the picture; the CJ image URLs stay as impression pixels. */
export const ALIEXPRESS_BANNER_IMAGE = "/banners/aliexpress-390x129.jpg";
export const ALIEXPRESS_WIDE_BANNER_IMAGE = "/banners/aliexpress-873x201.png";
export const ALIEXPRESS_AUTO_URL =
  "https://www.anrdoezrs.net/click-100494444-17242069";
export const ALIEXPRESS_AUTO_PIXEL =
  "https://www.awltovhc.com/image-100494444-17242069";
export const ALIEXPRESS_HOME_URL =
  "https://www.kqzyfj.com/click-100494444-17242063";
export const ALIEXPRESS_HOME_PIXEL =
  "https://www.tqlkg.com/image-100494444-17242063";

export const ALIEXPRESS_SHELF_URLS: Record<string, string> = {
  auto: ALIEXPRESS_AUTO_URL,
  home: ALIEXPRESS_HOME_URL,
};

export function aliexpressShelfUrl(key: string) {
  return ALIEXPRESS_SHELF_URLS[key] ?? ALIEXPRESS_AFFILIATE_URL;
}

/** Store IDs are public tracking IDs, set in the environment once each programme approves GoDesi. */
export function shopConfig() {
  return {
    amazonTag: process.env.AMAZON_ASSOCIATE_TAG?.trim() || null,
    ebayCampaignId: process.env.EBAY_CAMPAIGN_ID?.trim() || null,
    quicklyUrl: process.env.QUICKLLY_REFERRAL_URL?.trim() || null,
  };
}

export function amazonSearchUrl(query: string, tag: string) {
  const url = new URL("https://www.amazon.com/s");
  url.searchParams.set("k", query);
  url.searchParams.set("tag", tag);
  return url.toString();
}

/** eBay Partner Network's standard US tracking parameters on a search page. */
export function ebaySearchUrl(query: string, campaignId: string) {
  const url = new URL("https://www.ebay.com/sch/i.html");
  url.searchParams.set("_nkw", query);
  url.searchParams.set("mkcid", "1");
  url.searchParams.set("mkrid", "711-53200-19255-0");
  url.searchParams.set("siteid", "0");
  url.searchParams.set("campid", campaignId);
  url.searchParams.set("toolid", "10001");
  url.searchParams.set("mkevt", "1");
  return url.toString();
}

export type EbayFeaturedDeal = {
  id: string;
  category: "Fashion" | "Electronics" | "Motors";
  emoji: string;
  title: string;
  blurb: string;
  url: string;
  /** ISO 3166-1 alpha-2 country codes where this eBay deal is shown. */
  countries: readonly string[];
  /** Optional ISO timestamp after which a seasonal promo is automatically hidden. */
  expiresAt?: string;
};

export const EBAY_FEATURED_DEALS: readonly EbayFeaturedDeal[] = [
  {
    id: "ny-fashion",
    category: "Fashion",
    emoji: "✨",
    title: "New Year, New You Fashion",
    blurb: "Fresh wardrobe picks, sneakers, coats and accessories for the new year on eBay.",
    url: "https://www.ebay.com/e/fashion/new-year-new-you-fashion-sfc-122826-total?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
  },
  {
    id: "jewelry-watches",
    category: "Fashion",
    emoji: "💎",
    title: "Jewelry & Watches Gifting",
    blurb: "Fine jewelry, watches and holiday gift picks with eBay Authenticity Guarantee.",
    url: "https://www.ebay.com/e/fashion/jewelry-and-watches-december-gifting-sfc-121426?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
    expiresAt: "2026-12-21T05:00:00Z",
  },
  {
    id: "womens-fashion",
    category: "Fashion",
    emoji: "👗",
    title: "Women's Fashion Gifting",
    blurb: "Handbags, dresses, winter essentials and designer gifts for her.",
    url: "https://www.ebay.com/e/fashion/womens-fashion-december-gifting-sfc-121426?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
    expiresAt: "2026-12-21T05:00:00Z",
  },
  {
    id: "video-games-japan",
    category: "Electronics",
    emoji: "🎮",
    title: "Video Games from Japan",
    blurb: "Classic consoles, collector editions and rare Japanese gaming imports.",
    url: "https://www.ebay.com/e/_electronics/26-us-video-games-from-japan?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
  },
  {
    id: "meta-tech",
    category: "Electronics",
    emoji: "🥽",
    title: "Meta VR & Smart Tech Deals",
    blurb: "Headsets, accessories and smart-tech offers curated on eBay.",
    url: "https://www.ebay.com/e/_electronics/bro-meta?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
  },
  {
    id: "featured-electronics",
    category: "Electronics",
    emoji: "📱",
    title: "Featured Electronics Deals",
    blurb: "Limited-time savings on trending gadgets, audio and home tech.",
    url: "https://www.ebay.com/e/_electronics/shruti-dynamic-event-playground?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
  },
  {
    id: "motors-refurbished",
    category: "Motors",
    emoji: "🚗",
    title: "eBay Motors Refurbished Deals",
    blurb: "Certified refurbished auto gear, tools and accessories with warranty coverage.",
    url: "https://www.ebay.com/e/motors/buyrefurbished-ps-custom-non-laptop-listings?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=5339217570&toolid=20014&customid=&mkevt=1",
    countries: ["US"],
  },
];

/** Filter eBay affiliate deals by visitor ISO country code and optional expiry. */
export function ebayDealsForCountry(country?: string | null, now = new Date()): EbayFeaturedDeal[] {
  const code = (country ?? "").trim().toUpperCase();
  if (!code) return [];
  const nowMs = now.getTime();
  return EBAY_FEATURED_DEALS.filter(
    (d) => d.countries.includes(code) && (!d.expiresAt || nowMs < Date.parse(d.expiresAt)),
  );
}
