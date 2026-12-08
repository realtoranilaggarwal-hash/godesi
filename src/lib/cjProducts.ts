/**
 * CJ Affiliate product search (https://developers.cj.com/graphql/reference/Product%20Search):
 * real products from stores GoDesi has joined, with our tracking link, used to
 * fill thin Buy & sell categories. Only hand-picked stores are queried — the
 * joined list also includes bulk marketplaces whose catalogues are junk or adult.
 */

import { cachedQuery } from "@/lib/cache";

const ENDPOINT = "https://ads.api.cj.com/query";
const TTL = 6 * 60 * 60;
const BLOCKED_TITLE = /\b(test|sample|cannabis|sativa|marijuana|weed|skull)\b/i;

/** CJ advertiser ids of the joined stores worth showing. */
const STORES = {
  shadesOfLight: "5578269",
  andaSeat: "6936377",
  vyJewelry: "7455697",
  adagio: "304810",
  bluetti: "6191107",
  xSense: "7286313",
  petkit: "7454299",
  hostpapa: "2188468",
} as const;

type Feed = { store: string; keywords?: string[] };

/** Buy & sell category → the partner stores that sell that kind of thing. */
const CATEGORY_FEEDS: Record<string, Feed[]> = {
  "buy-sell-furniture": [
    { store: STORES.shadesOfLight, keywords: ["chair", "table", "stool"] },
    { store: STORES.andaSeat },
  ],
  "buy-sell-handicrafts-and-home-decor": [{ store: STORES.shadesOfLight }],
  "buy-sell-garden-and-outdoor": [
    { store: STORES.shadesOfLight, keywords: ["outdoor", "garden"] },
  ],
  "buy-sell-business-equipment-and-fixtures": [{ store: STORES.andaSeat }],
  "buy-sell-jewellery-and-gold": [{ store: STORES.vyJewelry }],
  "buy-sell-artificial-and-fashion-jewellery": [{ store: STORES.vyJewelry }],
  "buy-sell-indian-groceries-and-spices": [{ store: STORES.adagio }],
  "buy-sell-homemade-food-and-sweets": [{ store: STORES.adagio }],
  "buy-sell-mobiles-and-electronics": [{ store: STORES.bluetti }],
  "buy-sell-home-appliances": [{ store: STORES.xSense }],
  "buy-sell-pets-and-supplies": [{ store: STORES.petkit }],
  "buy-sell-domains-and-websites": [{ store: STORES.hostpapa }],
};

/** The all-categories page samples a few items from each store. */
const MIXED_FEEDS: Feed[] = [
  { store: STORES.shadesOfLight },
  { store: STORES.vyJewelry },
  { store: STORES.adagio },
  { store: STORES.bluetti },
  { store: STORES.andaSeat },
  { store: STORES.petkit },
];

export type PartnerProduct = {
  id: string;
  title: string;
  price: string | null;
  imageUrl: string;
  clickUrl: string;
  store: string;
};

export function hasPartnerFeed(categorySlug?: string) {
  return categorySlug ? categorySlug in CATEGORY_FEEDS : true;
}

function cjProductConfig() {
  const token = process.env.CJ_API_TOKEN?.trim();
  const companyId = process.env.CJ_COMPANY_ID?.trim();
  const websiteId = process.env.CJ_WEBSITE_ID?.trim();
  return token && companyId && websiteId
    ? { token, companyId, websiteId }
    : null;
}

type RawProduct = {
  id: string;
  title: string;
  advertiserName: string;
  imageLink: string | null;
  price: { amount: string; currency: string } | null;
  linkCode: { clickUrl: string } | null;
};

function isWebUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

async function searchFeed(
  feed: Feed,
  limit: number,
): Promise<PartnerProduct[]> {
  const config = cjProductConfig();
  if (!config) return [];
  const query = `query($companyId: ID!, $pid: ID!, $partnerIds: [ID!], $keywords: [String!], $limit: Int) {
    shoppingProducts(companyId: $companyId, partnerStatus: JOINED, partnerIds: $partnerIds, currency: "USD", availability: IN_STOCK, keywords: $keywords, limit: $limit) {
      resultList { id title advertiserName imageLink price { amount currency } linkCode(pid: $pid) { clickUrl } }
    }
  }`;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: {
        companyId: config.companyId,
        pid: config.websiteId,
        partnerIds: [feed.store],
        keywords: feed.keywords,
        limit,
      },
    }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`CJ products: HTTP ${response.status}`);
  const body = (await response.json()) as {
    data?: { shoppingProducts?: { resultList?: RawProduct[] } };
    errors?: { message: string }[];
  };
  if (body.errors?.length)
    throw new Error(`CJ products: ${body.errors[0].message}`);
  return (body.data?.shoppingProducts?.resultList ?? []).flatMap((item) => {
    const clickUrl = item.linkCode?.clickUrl;
    if (
      !isWebUrl(clickUrl) ||
      !isWebUrl(item.imageLink) ||
      !item.title ||
      BLOCKED_TITLE.test(item.title)
    )
      return [];
    const amount = item.price ? Number(item.price.amount) : NaN;
    return [
      {
        id: item.id,
        title: item.title.slice(0, 120),
        price:
          Number.isFinite(amount) && amount > 0
            ? `$${amount.toFixed(2)}`
            : null,
        imageUrl: item.imageLink,
        clickUrl,
        store: item.advertiserName,
      },
    ];
  });
}

const cachedPartnerProducts = cachedQuery(
  "cj-products",
  TTL,
  async (categorySlug: string | null, limit: number) => {
    const feeds = categorySlug
      ? (CATEGORY_FEEDS[categorySlug] ?? [])
      : MIXED_FEEDS;
    if (!feeds.length) return [];
    const per = Math.max(2, Math.ceil(limit / feeds.length));
    const lists = await Promise.all(feeds.map((feed) => searchFeed(feed, per)));
    // Interleave so one store doesn't fill the whole row.
    const seen = new Set<string>();
    const mixed: PartnerProduct[] = [];
    for (let index = 0; index < per; index += 1) {
      for (const list of lists) {
        const item = list[index];
        if (item && !seen.has(item.title)) {
          seen.add(item.title);
          mixed.push(item);
        }
      }
    }
    return mixed.slice(0, limit);
  },
);

/** Partner items for a Buy & sell category (or a mix for the main page); empty when CJ is off or down. */
export async function partnerProducts(
  categorySlug: string | undefined,
  limit = 10,
): Promise<PartnerProduct[]> {
  if (!cjProductConfig() || !hasPartnerFeed(categorySlug)) return [];
  try {
    return await cachedPartnerProducts(categorySlug ?? null, limit);
  } catch (error) {
    console.error(error);
    return [];
  }
}
