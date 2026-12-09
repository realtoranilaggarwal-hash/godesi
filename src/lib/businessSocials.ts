/** Social/profile links a business can add — drives the form and the profile page. */
export const BUSINESS_SOCIALS = [
  { key: "websiteUrl", label: "Website", icon: "🌐", placeholder: "https://yourbusiness.com" },
  { key: "instagramUrl", label: "Instagram", icon: "📸", placeholder: "https://instagram.com/yourhandle" },
  { key: "facebookUrl", label: "Facebook", icon: "📘", placeholder: "https://facebook.com/yourpage" },
  { key: "youtubeUrl", label: "YouTube", icon: "▶️", placeholder: "https://youtube.com/@yourchannel" },
  { key: "linkedinUrl", label: "LinkedIn", icon: "💼", placeholder: "https://linkedin.com/in/you" },
  { key: "xUrl", label: "X (Twitter)", icon: "✖️", placeholder: "https://x.com/yourhandle" },
  { key: "tiktokUrl", label: "TikTok", icon: "🎵", placeholder: "https://tiktok.com/@yourhandle" },
  { key: "threadsUrl", label: "Threads", icon: "🧵", placeholder: "https://threads.net/@yourhandle" },
  { key: "telegramUrl", label: "Telegram", icon: "✈️", placeholder: "https://t.me/yourchannel" },
  {
    key: "whatsappChannelUrl",
    label: "WhatsApp channel or group",
    icon: "💬",
    placeholder: "https://whatsapp.com/channel/…",
  },
  { key: "pinterestUrl", label: "Pinterest", icon: "📌", placeholder: "https://pinterest.com/you" },
  { key: "snapchatUrl", label: "Snapchat", icon: "👻", placeholder: "https://snapchat.com/add/you" },
  { key: "linktreeUrl", label: "Linktree", icon: "🌳", placeholder: "https://linktr.ee/yourname" },
  { key: "aiLoungeUrl", label: "AI Lounge", icon: "🤖", placeholder: "https://ai.lounge.ai/@you" },
  { key: "alignableUrl", label: "Alignable", icon: "🤝", placeholder: "https://alignable.com/your-town/your-business" },
  { key: "mapsUrl", label: "Google Maps / Business", icon: "📍", placeholder: "https://maps.app.goo.gl/…" },
  { key: "yelpUrl", label: "Yelp", icon: "⭐", placeholder: "https://yelp.com/biz/…" },
  {
    key: "googleReviewUrl",
    label: "Review us on Google",
    icon: "✍️",
    placeholder: "https://g.page/r/…/review",
  },
  {
    key: "reviewsUrl",
    label: "Read our reviews",
    icon: "⭐",
    placeholder: "https://trustindex.io/reviews/yourwebsite.com",
  },
  { key: "zillowUrl", label: "Zillow profile", icon: "🏡", placeholder: "https://zillow.com/profile/…" },
  { key: "realtorUrl", label: "Realtor.com profile", icon: "🏘️", placeholder: "https://realtor.com/realestateagents/…" },
  { key: "homesUrl", label: "Homes.com profile", icon: "🏠", placeholder: "https://homes.com/real-estate-agents/…" },
  // Music platforms — the form only asks these on DJ / band / singer listings.
  { key: "soundcloudUrl", label: "SoundCloud", icon: "☁️", placeholder: "https://soundcloud.com/yourdjname" },
  { key: "spotifyUrl", label: "Spotify", icon: "🎧", placeholder: "https://open.spotify.com/artist/…" },
  { key: "mixcloudUrl", label: "Mixcloud", icon: "🎚️", placeholder: "https://mixcloud.com/yourdjname" },
  { key: "beatportUrl", label: "Beatport", icon: "🎛️", placeholder: "https://beatport.com/artist/…" },
  { key: "twitchUrl", label: "Twitch", icon: "📺", placeholder: "https://twitch.tv/yourchannel" },
] as const;

export type BusinessSocialKey = (typeof BUSINESS_SOCIALS)[number]["key"];

/** Music-platform link keys — the form only asks these on performer listings. */
export const MUSIC_SOCIAL_KEYS: readonly BusinessSocialKey[] = [
  "soundcloudUrl",
  "spotifyUrl",
  "mixcloudUrl",
  "beatportUrl",
  "twitchUrl",
];

/**
 * Subcategories that book performers — the only listings where music links
 * and a "Book me" prompt make sense. DJ & Sound aliases (Stage & Sound
 * Rentals, Dhol & Baraat) and the music Anchors & Artists subs are included.
 */
export const MUSIC_SUBCATEGORY_SLUGS = [
  "events-wedding-dj-and-sound",
  "events-wedding-stage-and-sound-rentals",
  "events-wedding-dhol-and-baraat",
  "events-wedding-live-bands",
  "events-wedding-singers",
] as const;

export function isMusicSubcategory(slug?: string | null) {
  return slug
    ? (MUSIC_SUBCATEGORY_SLUGS as readonly string[]).includes(slug)
    : false;
}

/** Round brand-colored icons for social links, matching the share icons. */
export const SOCIAL_ICON_STYLES: Record<string, { glyph: string; style: string }> = {
  websiteUrl: { glyph: "🌐", style: "bg-indigo-600 text-white" },
  instagramUrl: {
    glyph: "📸",
    style: "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white",
  },
  facebookUrl: { glyph: "f", style: "bg-[#1877F2] text-white" },
  youtubeUrl: { glyph: "▶", style: "bg-[#FF0000] text-white" },
  linkedinUrl: { glyph: "in", style: "bg-[#0A66C2] text-white" },
  xUrl: { glyph: "𝕏", style: "bg-black text-white" },
  tiktokUrl: { glyph: "♪", style: "bg-black text-white" },
  threadsUrl: { glyph: "@", style: "bg-black text-white" },
  telegramUrl: { glyph: "✈", style: "bg-[#26A5E4] text-white" },
  whatsappChannelUrl: { glyph: "💬", style: "bg-[#25D366] text-white" },
  pinterestUrl: { glyph: "P", style: "bg-[#E60023] text-white" },
  snapchatUrl: { glyph: "👻", style: "bg-[#FFFC00] text-black" },
  yelpUrl: { glyph: "★", style: "bg-[#D32323] text-white" },
  mapsUrl: { glyph: "📍", style: "bg-[#34A853] text-white" },
  googleReviewUrl: { glyph: "G", style: "bg-[#4285F4] text-white" },
};
