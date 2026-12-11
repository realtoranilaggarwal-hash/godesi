import Link from "next/link";

/**
 * Fills a placement nobody has bought and Google has not filled. An empty band
 * earns nothing and looks broken, so the space sells Godesi instead: post a
 * requirement, list a business, get wedding quotes. Deterministic per slot so
 * the server and the browser render the same promo.
 */
const PROMOS = [
  {
    emoji: "🏪",
    title: "List your business free",
    text: "A page with photos, reviews, WhatsApp and a QR card.",
    cta: "Create my card",
    href: "/signup",
    tone: "from-indigo-600 to-violet-600",
  },
  {
    emoji: "📣",
    title: "Need a quote?",
    text: "Post what you need and desi businesses come back to you.",
    cta: "Post a requirement",
    href: "/leads/new",
    tone: "from-emerald-600 to-teal-600",
  },
  {
    emoji: "💍",
    title: "Planning a wedding?",
    text: "Caterers, decorators, priests, mehndi, photographers.",
    cta: "Get wedding quotes",
    href: "/wedding",
    tone: "from-rose-500 to-amber-500",
  },
  {
    emoji: "🎟️",
    title: "Selling event tickets?",
    text: "List your garba, concert or mela free and sell on Godesi.",
    cta: "List an event",
    href: "/events/new",
    tone: "from-fuchsia-600 to-pink-600",
  },
  {
    emoji: "🏠",
    title: "Selling or renting?",
    text: "Post a home, a room or a flat to desi buyers near you.",
    cta: "Post a property",
    href: "/listings/new?kind=PROPERTY_SALE",
    tone: "from-sky-600 to-blue-700",
  },
  {
    emoji: "🏆",
    title: "GoDesi Elite",
    text: "Desi leaders, founders and professionals recognised here.",
    cta: "See who's in",
    href: "/desi-elite",
    tone: "from-amber-600 to-orange-600",
  },
  {
    emoji: "🌐",
    title: "Free GoDesi.wiki membership",
    text: "List free and you are published on GoDesi.wiki too, with free SEO.",
    cta: "See what you get",
    href: "/marketing",
    tone: "from-amber-600 to-slate-800",
  },
  {
    emoji: "🎧",
    title: "DJs — free DJs.wiki listing",
    text: "List in the DJ section and you are published on DJs.wiki too.",
    cta: "List free for a year",
    href: "/categories/events-wedding-dj-and-sound",
    tone: "from-fuchsia-700 to-purple-800",
  },
  {
    emoji: "🎁",
    title: "Earn while you refer",
    text: "Points for every friend who lists, redeemable for coupons.",
    cta: "See rewards",
    href: "/rewards",
    tone: "from-purple-600 to-indigo-700",
  },
  {
    emoji: "✈️",
    title: "GoDesi Travel",
    text: "Cheap flights & hotels to India — compare every airline.",
    cta: "Search fares",
    href: "/travel",
    tone: "from-cyan-500 to-indigo-600",
  },
  {
    emoji: "⚖️",
    title: "Flight delayed or cancelled?",
    text: "You could be owed up to $650 — it takes a minute to check.",
    cta: "Check my flight",
    href: "/travel",
    tone: "from-slate-600 to-indigo-700",
  },
  {
    emoji: "🗺️",
    title: "Cheap fares on the map",
    text: "Live flight deals from your city — tap a route, see the price.",
    cta: "Open the deals map",
    href: "/travel",
    tone: "from-teal-500 to-cyan-600",
  },
  {
    emoji: "🛒",
    title: "Start your online store",
    text: "Shopify free trial — open a shop and sell to desi customers.",
    cta: "Try Shopify free",
    href: "https://shopify.pxf.io/POW4GX",
    tone: "from-green-600 to-emerald-700",
  },
] as const;

/** Sells the slot itself: every advertiser gets a live views & clicks dashboard. */
const AD_STATS_PROMO = {
  emoji: "📊",
  title: "Advertise here — see every view & click",
  text: "Your own live dashboard comes with every GoDesi banner.",
  cta: "Advertise",
  href: "/advertise",
  tone: "from-orange-500 via-pink-600 to-purple-700",
};

/** Ready-made creatives for the shapes they fit. */
const AD_STATS_IMAGES = [
  { src: "/banners/advertise-stats-970x90.png", width: 970, height: 90 },
  { src: "/banners/advertise-stats-320x100.png", width: 320, height: 100 },
  { src: "/banners/advertise-here-160x600.jpg", width: 160, height: 600 },
  { src: "/banners/advertise-here-300x600.jpg", width: 300, height: 600 },
];

/** Sells GoDesi's live radio, which keeps playing while visitors browse. */
const RADIO_PROMO = {
  emoji: "📻",
  title: "Desi radio, live 24/7",
  text: "Keeps playing while you browse. Nothing to download.",
  cta: "Listen live",
  href: "/live-radio",
  tone: "from-orange-500 via-pink-600 to-purple-700",
};

const RADIO_IMAGES = [
  { src: "/banners/radio-live-970x90.png", width: 970, height: 90 },
  { src: "/banners/radio-live-728x90.png", width: 728, height: 90 },
  { src: "/banners/radio-live-320x100.png", width: 320, height: 100 },
  { src: "/banners/radio-live-300x250.png", width: 300, height: 250 },
];

/** The creative whose shape is within 10% of the slot's. */
function fitting(
  images: { src: string; width: number; height: number }[],
  ratio: number,
) {
  return images.find(
    (creative) => Math.abs(creative.width / creative.height - ratio) / ratio < 0.1,
  );
}

export function HousePromo({
  width,
  height,
  /** Anything stable about the placement, so two slots on a page differ. */
  seed = "",
  className = "",
}: {
  width: number;
  height: number;
  seed?: string;
  className?: string;
}) {
  let hash = 0;
  for (const character of seed) hash = (hash * 31 + character.charCodeAt(0)) % 9973;
  const ratio = width / height;
  // Empty slots take turns selling ad space and the radio.
  const radioTurn = hash % 2 === 1;
  const promoImage = radioTurn ? RADIO_PROMO : AD_STATS_PROMO;
  // Every leaderboard-like strip (970×90, 728×90, 468×60) takes a wide one.
  const image = radioTurn
    ? ratio >= 7
      ? width < 900
        ? RADIO_IMAGES[1]
        : RADIO_IMAGES[0]
      : fitting(RADIO_IMAGES, ratio)
    : ratio >= 7
      ? AD_STATS_IMAGES[0]
      : fitting(AD_STATS_IMAGES, ratio);

  if (image) {
    return (
      <Link
        href={promoImage.href}
        title={promoImage.title}
        style={{ maxWidth: width }}
        className={`mx-auto block overflow-hidden rounded-xl transition hover:opacity-95 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          alt={`${promoImage.title}. ${promoImage.text}`}
          width={image.width}
          height={image.height}
          loading="lazy"
          className="h-auto w-full"
        />
      </Link>
    );
  }

  // Every other empty slot of the other shapes sells advertising too.
  const promo =
    hash % 3 === 0
      ? AD_STATS_PROMO
      : hash % 3 === 1
        ? RADIO_PROMO
        : PROMOS[Math.floor(hash / 3) % PROMOS.length];
  const tall = height > width;

  return (
    <Link
      href={promo.href}
      target={promo.href.startsWith("http") ? "_blank" : undefined}
      rel={promo.href.startsWith("http") ? "noopener noreferrer" : undefined}
      style={{ aspectRatio: `${width} / ${height}`, maxWidth: width }}
      className={`mx-auto flex flex-col justify-center gap-1 overflow-hidden rounded-xl bg-gradient-to-br ${promo.tone} p-3 text-center text-white transition hover:opacity-95 ${className}`}
    >
      <span className={tall ? "text-3xl" : "text-2xl"}>{promo.emoji}</span>
      <span className="text-sm font-black leading-tight">{promo.title}</span>
      <span className="text-[11px] leading-snug text-white/90">{promo.text}</span>
      <span className="mt-0.5 text-[11px] font-bold underline">{promo.cta} →</span>
    </Link>
  );
}
