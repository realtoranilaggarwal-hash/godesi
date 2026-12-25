/** Every GoDesi section, as shown in the ☰ menu and the home page grid. */
export type SiteMenuLink = { href: string; label: string; icon: string };

const NAV: SiteMenuLink[] = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/search", label: "Cards", icon: "🪪" },
  { href: "/leads", label: "Leads", icon: "📋" },
  { href: "/events", label: "Events", icon: "🎟️" },
  { href: "/gigs", label: "Gigs", icon: "🛠️" },
  { href: "/jobs", label: "Jobs", icon: "💼" },
  { href: "/travel", label: "Travel", icon: "✈️" },
  { href: "/blog", label: "Blog", icon: "✍️" },
  { href: "/real-estate", label: "Real Estate", icon: "🏢" },
  { href: "/rooms", label: "Rooms", icon: "🛋️" },
  { href: "/marketplace", label: "Buy & Sell", icon: "🛍️" },
  { href: "/classifieds", label: "Classifieds", icon: "📣" },
  { href: "/wedding", label: "Wedding", icon: "💐" },
  { href: "/religious", label: "Temples", icon: "🛕" },
  { href: "/connect", label: "Connect", icon: "🤝" },
  { href: "/chatter", label: "Gapodi Chatter", icon: "💬" },
  { href: "/rishta", label: "Rishta", icon: "💍" },
  { href: "/clubs", label: "Clubs", icon: "🎤" },
  { href: "/farmaish", label: "Farmaish", icon: "🎶" },
  { href: "/farmaish/awards", label: "Best Singer Awards", icon: "🏆" },
  { href: "/venues", label: "Venues", icon: "🏛️" },
  { href: "/website", label: "Website Preview", icon: "🌐" },
  { href: "/people", label: "People", icon: "👥" },
  { href: "/professionals", label: "Professionals", icon: "👔" },
  { href: "/news", label: "News", icon: "📰" },
  { href: "/bollywood", label: "Bollywood", icon: "🎬" },
  { href: "/complaints", label: "Complaints", icon: "⚠️" },
  { href: "/trending", label: "Trending", icon: "🔥" },
  { href: "/desi-elite", label: "GoDesi Elite", icon: "🏆" },
  { href: "/leaderboard", label: "Top members", icon: "🏅" },
];

/** Home first, then every other section A–Z. */
export function siteMenuLinks(): SiteMenuLink[] {
  const [homeLink, ...otherNav] = NAV;
  return [
    homeLink,
    ...[
      ...otherNav,
      { href: "/daily", label: "GoDesi Daily", icon: "☀️" },
      { href: "/games", label: "Games", icon: "🎮" },
      { href: "/live-radio", label: "Live Radio", icon: "🎧" },
      { href: "/live-tv", label: "Live TV", icon: "📺" },
      { href: "/journalists", label: "Journalists", icon: "🗞️" },
      { href: "/buzz", label: "#godesi wall", icon: "🌍" },
      { href: "/walloffame", label: "Wall of Fame", icon: "🧱" },
      { href: "/alumni", label: "Find batchmates", icon: "🎓" },
      { href: "/rishta/new", label: "Post Rishta", icon: "💍" },
      { href: "/resources", label: "Links", icon: "🔗" },
      { href: "/deals", label: "Deals", icon: "🏷️" },
      { href: "/coupons", label: "Coupons", icon: "🎟️" },
      { href: "/shop", label: "Shop", icon: "🛍️" },
      { href: "/festivals", label: "Festivals", icon: "🪔" },
      { href: "/pooja", label: "Video pooja", icon: "🙏" },
      { href: "/visa-bulletin", label: "Visa Bulletin", icon: "🛂" },
      { href: "/usd-to-inr", label: "$ to ₹ today", icon: "💱" },
      { href: "/crypto-fear-greed", label: "Crypto mood", icon: "😱" },
      { href: "/guide", label: "City guides", icon: "🗺️" },
      { href: "/marketing", label: "Free SEO", icon: "🌐" },
      { href: "/advertise", label: "Advertise", icon: "📢" },
      { href: "/pricing", label: "Pricing", icon: "⭐" },
      { href: "/tools", label: "Free tools", icon: "🧰" },
      { href: "/earn", label: "Money & side hustles", icon: "💸" },
      { href: "/marketing-shop", label: "Marketing Shop", icon: "🛒" },
      { href: "/rewards", label: "Refer & earn", icon: "🎁" },
    ].sort((a, b) =>
      a.label
        .replace(/^\W+/, "")
        .localeCompare(b.label.replace(/^\W+/, ""), "en", {
          sensitivity: "base",
        }),
    ),
  ];
}
