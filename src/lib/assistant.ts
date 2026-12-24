import { db } from "@/lib/db";
import { searchBusinesses, type BusinessListItem } from "@/lib/businesses";
import { CATEGORY_TREE } from "@/lib/categories";
import { formatEventDate, hidesSeatsLeft, seatsLeft } from "@/lib/events";
import { formatMoney } from "@/lib/format";
import { siteMenuLinks } from "@/lib/siteMenu";
import { SITE } from "@/lib/site";
import { venueSeoPath } from "@/lib/venueMarketplace";

const STOPWORDS = new Set([
  "a", "an", "and", "any", "are", "best", "can", "find", "for", "get", "good",
  "hi", "hello", "how", "i", "in", "is", "it", "looking", "me", "my", "near",
  "need", "of", "on", "or", "please", "show", "some", "the", "to", "want",
  "was", "what", "where", "who", "with", "you", "your",
  "godesi", "com", "www", "http", "https", "why", "not", "have", "has", "there",
  "does", "tell", "about", "know", "recommend", "recommended", "which", "should",
]);

type SitePage = {
  match: RegExp;
  name: string;
  url: string;
  pitch: string;
};

/**
 * GoDesi's own features, matched from the question so the assistant sends
 * visitors to the right page instead of saying "we don't have that".
 */
const SITE_PAGES: SitePage[] = [
  {
    match: /\bradio|\bfm\b|gurbani|\blisten|\b(bollywood|hindi|punjabi|tamil|desi) songs/i,
    name: "Live desi radio",
    url: "/live-radio",
    pitch:
      "Tons of desi radio stations (Hindi, Punjabi, Tamil, Gurbani, UK and US desi radio) play right on the page, plus a free search across thousands more. Nothing to download, and the mini player keeps playing while you browse listings.",
  },
  {
    match: /\bradio|\b(tv|television|radio) (station|channel)|\b(add|submit|list)(s|ed|ing)?\b.{0,20}\b(station|channel)/i,
    name: "Add your radio station or TV channel",
    url: "/live/submit",
    pitch:
      "Own a radio station or TV channel? Add it so people searching GoDesi find and play it (free for charity, non-profit and community stations).",
  },
  {
    match: /\btv\b|television|news channel|live news/i,
    name: "Live desi TV",
    url: "/live-tv",
    pitch: "Desi news channels in Hindi, English, Marathi, Malayalam, Kannada and Tamil, live on the page.",
  },
  {
    match:
      /(post|add|list|create|submit|host|sell|promote|organi[sz]e|advertise)\w*\b.{0,30}\bevents?\b|\bevents?\b.{0,30}\b(post|add|list|create|tickets? sell|organi[sz]er)/i,
    name: "Post an event",
    url: "/events/new",
    pitch:
      "Organisers post events free, set ticket prices and seats, take online payments and send QR tickets. How it works: /faq#can-i-post-events-and-sell-tickets",
  },
  {
    match:
      /^(?=[\s\S]*\b(?:new year(?:'?s)?|nye|royal albert|newyearevesparty|dec(?:ember)?\s*31|godesi\s*pass|party)\b)(?=[\s\S]*(?:\b(seat|seats|seating|table|tables)\b.{0,30}\b(assign\w*|dance floor|where|how|vip|group|back|front)\b|\b(assign\w*|dance floor|where will we sit)\b.{0,30}\b(seat|seats|seating|table|tables)\b))/i,
    name: "NYE 2027 Seat & Table Assignment Policy",
    url: "/faq#nye-seat-assignment",
    pitch:
      "At the Grand New Year's Eve Party, tables closest to the dance floor are VIP tables. Further from the dance floor, seat assignments depend on how much guests paid per ticket and their group size — for example, a group of 8 who paid $80 each will be seated further back compared to a group of 8 who paid $100 each. Contact Rachna (908-421-1685) or Anil (732-983-7958) for seating questions.",
  },
  {
    match:
      /^(?=[\s\S]*\b(?:new year(?:'?s)?|nye|royal albert|newyearevesparty|dec(?:ember)?\s*31)\b)(?=[\s\S]*(?:\b(?:refunds?|non[- ]?refundable|cancell?(?:ation|ed|ing)?|money back|no[- ]?show)\b|\btransfer(?:ring)?\b[\s\S]*\btickets?\b|\btickets?\b[\s\S]*\btransfer(?:ring|s)?\b))/i,
    name: "NYE 2027 Refund & Cancellation Policy",
    url: "/events/new-year-eves-party-2027-edison#refund-policy",
    pitch:
      "All New Year's Eve Party ticket purchases are final, non-refundable, and non-cancellable (including personal cancellations, illness, travel issues, or no-shows). Ticket transfers to another guest are allowed if approved by the organizers in advance before the event. If organizers cancel without rescheduling, a full refund is issued to the original purchaser; significant date or venue changes are communicated with applicable refund rights honored.",
  },
  {
    match:
      /\bgodesi\s*pass\b|\bgo\s*desi\s*pass\b|\b75\s*(?:dollar|dollars|ticket|tickets|pass)\b|\$75\b|\bbalcony\s*(?:seat|seats|ticket|tickets|pass)\b/i,
    name: "What Is the $75 GoDesi Pass?",
    url: "/blog/what-is-godesi-pass",
    pitch:
      "The $75 GoDesi Pass is our introductory club-style balcony ticket for the Grand NYE 2027 Party — ideal for guests who want to dance, enjoy the DJ, mingle with the crowd, and make friends. Balcony chairs are first come, first served so you can sit together; the only thing not guaranteed is a reserved dining table (you may or may not have one), while you still get the premium open bar till 12 AM, all 35 food items + live stations, and full dance floor access. Introductory price ($75 early, $100 regular) will go up since venue costs are high. Every NYE 2027 ticket buyer also gets a free 1-year GoDesi Pass: joining our community of party-goers with first preference & invites to upcoming events, discounts we negotiate directly with organizers, unused singer & celebrity passes shared with members first, and 1 year of free entry to GoDesi.com-hosted/promoted events (or discounted tickets per organizer agreement). Book at /events/new-year-eves-party-2027-edison.",
  },
  {
    match: /\b(venue|venues|banquet|ballroom|party hall|wedding hall|hall rental|event space|parlor banquet)\b/i,
    name: "GoDesi National Venue Marketplace",
    url: "/venues",
    pitch:
      "Search banquet halls, wedding venues, party halls, and multi-hall venues nationwide across all 50 US states by state, city, ZIP, category, event type, and guest capacity. GoDesi is a marketing and lead-generation platform — NOT a booking agent; venues handle pricing, availability, contracts, and deposits directly. Venue owners can self-onboard at /venues/join and manage halls & media at /venues/dashboard.",
  },
  {
    match: /\b(farmaish|jhoomio|song request|request a song|live singer|singing club|tip.*singer|qr.*song)\b/i,
    name: "GoDesi Farmaish / Jhoomio (Live Song Requests)",
    url: "/farmaish",
    pitch:
      "Singers, DJs, bands, and singing clubs create a free QR song-request board at /farmaish/new (also accessible at Jhoomio.com). Guests scan without logging in to request songs, boost queue priority with Stripe tips, upvote songs, and rate the performer 1–5 stars.",
  },
  {
    match: /\b(best singer|singer award|bestsingerawards|awards leaderboard|2027 singer)\b/i,
    name: "Best Singer Awards 2027",
    url: "/farmaish/awards",
    pitch:
      "The Best Singer Awards 2027 leaderboard (also at BestSingerAwards.com) ranks singers, DJs, live bands, and singing clubs based on verified Farmaish ratings, crowd votes, and gigs across the 2027 season.",
  },
  {
    match: /\b(unclaimed|unlock.*lead|pay per lead|pay-per-lead|buy.*lead|claim.*package|claim.*fee|50.*lead|\$50.*lead)\b/i,
    name: "Unclaimed Listings, Pay-per-Lead Unlock & Paid Claim Package",
    url: "/faq#unclaimed-leads-and-paid-claim",
    pitch:
      "Unclaimed businesses and venues stay active on GoDesi with direct phone/WhatsApp/website masked, and customer inquiries go to GoDesi first. Owners have two choices: (1) unlock any individual lead via Stripe ($50 for venues, $35 for businesses, or custom price), OR (2) claim their listing with the GoDesi Marketing Package (Featured profile, banners, AI SEO website) to unlock direct contact links and receive all future leads directly at $0 per lead.",
  },
  {
    match: /\bevents?\b|part(y|ies)|concert|garba|dandiya|diwali|holi|new year|nye|tickets?/i,
    name: "Events",
    url: "/events",
    pitch: "All upcoming desi events, parties and concerts with tickets in one place.",
  },
  {
    match:
      /\b(find|search|looking for|where (can|do) i (get|find|buy)|near me|recommend|suggest|any good|best)\b/i,
    name: "Search GoDesi",
    url: "/find",
    pitch:
      "Type it in the search bar at the top: one search shows matching GoDesi listings and, alongside them, web results from the relevant categories, all on one page, so there's no need to hop across sites.",
  },
  {
    match: /trend|hashtag|viral|what'?s happening|buzz/i,
    name: "Trending",
    url: "/trending",
    pitch:
      "Type any hashtag or keyword and GoDesi pulls live headlines and public posts about it from across the web onto one page.",
  },
  {
    match: /website|web ?site|\bseo\b|google|search engine|domain|online presence|web design|get found|show up/i,
    name: "Get a website",
    url: "/website",
    pitch:
      "Build your own site or have GoDesi's team build it: mobile-friendly, search-engine optimised and fully automated on new technology, so pages open fast and SEO runs in real time with GoDesi's built-in tools instead of paying outside IT people.",
  },
  {
    match: /\bseo\b|marketing|promot|visibility|google rank/i,
    name: "Free SEO and marketing",
    url: "/marketing",
    pitch: "Free marketing and SEO for GoDesi members.",
  },
  {
    match: /(list|add|register|claim)\w*\b.{0,20}\b(business|shop|store|company|restaurant|services?)\b/i,
    name: "List your business free",
    url: "/signup",
    pitch: "Businesses list free and get found in GoDesi search; upgrade options at /pricing.",
  },
  {
    match:
      /\b(delete|remove|removal|close|deactivate|take down)\b.{0,30}\b(business|listing|card|profile|page)\b|\b(business|listing|card)\b.{0,30}\b(delete|remove|removal)\b/i,
    name: "How to remove a business listing",
    url: "/faq#how-do-i-remove-my-listing-or-data",
    pitch: `Listing on GoDesi.com is completely free and brings ongoing views and customers (check your listing's view count before giving up that traffic). Hard-deleting frees up the old URL and QR code slug so another business could theoretically claim it later, and once removed a business cannot be re-added for life. To request removal anyway, email ${SITE.supportEmail}.`,
  },
];

/** One "by the way" per answer, so every reply also shows off a GoDesi feature. */
const BY_THE_WAY = ["/website", "/find", "/trending", "/live-radio"];

/** Longest words first: "electrician" is a better query than "pune" for ranking. */
function allKeywords(text: string) {
  const seen = new Set<string>();
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word) && !seen.has(word) && seen.add(word))
    .sort((a, b) => b.length - a.length);
}

function keywords(text: string) {
  return allKeywords(text).slice(0, 4);
}

export type AssistantSource = { name: string; url: string };

function businessLine(b: BusinessListItem) {
  const rating = b.reviewCount ? `${b.rating.toFixed(1)}★ (${b.reviewCount})` : "no reviews yet";
  const category = [b.categoryName ?? b.category, b.subcategoryName].filter(Boolean).join(" › ");
  return `- ${b.name} — ${category}, ${b.city}, ${rating}, plan ${b.plan}. Link: /business/${b.slug}`;
}

/**
 * Builds the grounding block for the assistant: only real Godesi rows, so the
 * model recommends listings that exist instead of inventing businesses.
 */
export async function buildContext(question: string) {
  const words = keywords(question);
  const pages = SITE_PAGES.filter((page) => page.match.test(question));
  const tips = BY_THE_WAY.filter((url) => !pages.some((page) => page.url === url));
  const tipUrl = tips[Math.floor(Math.random() * tips.length)] ?? BY_THE_WAY[0];
  const tip = SITE_PAGES.find((page) => page.url === tipUrl)!;

  const results = await Promise.all(
    (words.length ? words : [""]).map((word) =>
      searchBusinesses({ q: word || undefined, take: 8 }),
    ),
  );

  const businesses: BusinessListItem[] = [];
  for (const list of results) {
    for (const item of list) {
      if (!businesses.some((existing) => existing.id === item.id)) businesses.push(item);
    }
  }
  const shortlist = businesses.slice(0, 10);

  const wantsVenues = /\b(venue|venues|banquet|ballroom|party hall|wedding hall|hall|event space|parlor)\b/i.test(
    question,
  );
  const wantsFarmaish =
    /\b(farmaish|jhoomio|song request|request a song|live singer|singer|singing|dj|band|awards?|tip.*singer|qr.*song)\b/i.test(
      question,
    );

  const GENERIC_VENUE_TERMS = new Set([
    "venue", "venues", "banquet", "banquets", "ballroom", "ballrooms",
    "hall", "halls", "party", "wedding", "event", "events", "space", "spaces", "rental",
    "guests", "guest", "people", "capacity", "seats", "open", "active", "available",
  ]);
  const GENERIC_FARMAISH_TERMS = new Set([
    "farmaish", "jhoomio", "song", "songs", "request", "requests", "live",
    "singer", "singers", "singing", "dj", "djs", "band", "bands", "club", "clubs",
    "award", "awards", "board", "boards", "qr", "tip", "tips", "music",
    "open", "active", "available", "current", "tonight", "today", "now", "session", "sessions",
  ]);

  const allWords = allKeywords(question);
  const rawVenueTerms = allWords.filter((w) => !GENERIC_VENUE_TERMS.has(w));
  const capacityToken = rawVenueTerms.find((w) => /^\d{2,4}$/.test(w));
  const minVenueCapacity = capacityToken ? Number(capacityToken) : undefined;
  const venueTerms = rawVenueTerms.filter((w) => w !== capacityToken).slice(0, 4);
  const farmaishTerms = allWords.filter((w) => !GENERIC_FARMAISH_TERMS.has(w)).slice(0, 4);

  const [events, leads, matchingVenues, matchingFarmaish] = await Promise.all([
    db.event.findMany({
      where: { status: "APPROVED", startsAt: { gte: new Date() } },
      orderBy: { startsAt: "asc" },
      take: 5,
    }),
    db.lead.count({ where: { status: "OPEN" } }),
    wantsVenues || venueTerms.length > 0
      ? db.venue.findMany({
          where: {
            status: "ACTIVE",
            ...(minVenueCapacity ? { maxCapacity: { gte: minVenueCapacity } } : {}),
            ...(venueTerms.length > 0
              ? {
                  AND: venueTerms.map((w) => ({
                    OR: [
                      { name: { contains: w, mode: "insensitive" } },
                      { city: { contains: w, mode: "insensitive" } },
                      { state: { contains: w, mode: "insensitive" } },
                      { zipCode: { contains: w, mode: "insensitive" } },
                      { address: { contains: w, mode: "insensitive" } },
                      { description: { contains: w, mode: "insensitive" } },
                    ],
                  })),
                }
              : {}),
          },
          orderBy: [{ featured: "desc" }, { verified: "desc" }, { updatedAt: "desc" }],
          take: 6,
          select: {
            id: true,
            slug: true,
            name: true,
            city: true,
            state: true,
            stateSlug: true,
            maxCapacity: true,
            featured: true,
            verified: true,
          },
        })
      : Promise.resolve([]),
    wantsFarmaish
      ? db.farmaishBoard.findMany({
          where: {
            status: "OPEN",
            ...(farmaishTerms.length > 0
              ? {
                  AND: farmaishTerms.map((w) => ({
                    OR: [
                      { title: { contains: w, mode: "insensitive" } },
                      { performerName: { contains: w, mode: "insensitive" } },
                      { venue: { contains: w, mode: "insensitive" } },
                      { city: { contains: w, mode: "insensitive" } },
                    ],
                  })),
                }
              : {}),
          },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            slug: true,
            title: true,
            performerName: true,
            performerType: true,
            venue: true,
            city: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const lines = [
    pages.length
      ? `GoDesi pages for this question:\n${pages
          .map((page) => `- ${page.name} — ${page.pitch} Link: ${page.url}`)
          .join("\n")}`
      : "GoDesi pages for this question: none matched; check ALL SECTIONS.",
    `ALL SECTIONS: ${siteMenuLinks()
      .map((link) => `${link.label} ${link.href}`)
      .join(", ")}, Live radio /live-radio, Live TV /live-tv, Add your radio station or TV channel /live/submit, Post an event /events/new, Search /find, Get a website /website, FAQ /faq.`,
    `BY THE WAY tip: ${tip.name} — ${tip.pitch} Link: ${tip.url}`,
    `Categories on Godesi: ${CATEGORY_TREE.map((c) => c.name).join(", ")}.`,
    `Open buyer requirements right now: ${leads} (browse at /leads).`,
    shortlist.length
      ? `Matching listings:\n${shortlist.map(businessLine).join("\n")}`
      : "Matching listings: none found for this question.",
    matchingVenues.length
      ? `Matching venues:\n${matchingVenues
          .map((v) => {
            const loc = [v.city, v.state].filter(Boolean).join(", ");
            const cap = v.maxCapacity;
            const capStr = cap ? `, up to ${cap} guests` : "";
            return `- ${v.name}${loc ? ` (${loc})` : ""}${capStr}. Link: ${venueSeoPath(v)}`;
          })
          .join("\n")}`
      : "Matching venues: none found for this question.",
    matchingFarmaish.length
      ? `Live Farmaish boards:\n${matchingFarmaish
          .map((f) => {
            const loc = [f.venue, f.city].filter(Boolean).join(", ");
            return `- ${f.title} by ${f.performerName} (${f.performerType})${loc ? ` at ${loc}` : ""}. Link: /farmaish/${f.slug}`;
          })
          .join("\n")}`
      : "Live Farmaish boards: none active for this question.",
    events.length
      ? `Upcoming events:\n${events
          .map(
            (e) =>
              `- ${e.title} — ${formatEventDate(e.startsAt, e.timeZone)}, ${e.venue}, ${e.city}, ${
                e.price > 0 ? formatMoney(e.price, e.currency) : "free"
              }, ${hidesSeatsLeft(e) ? "limited seats" : `${seatsLeft(e)} seats left`}. Link: /events/${e.slug}`,
          )
          .join("\n")}`
      : "Upcoming events: none scheduled.",
  ];

  // The route keeps a business chip only if the reply recommends it.
  const sources: AssistantSource[] = [
    ...pages.map((page) => ({ name: page.name, url: page.url })),
    ...shortlist.map((b) => ({ name: b.name, url: `/business/${b.slug}` })),
    ...matchingVenues.map((v) => ({ name: v.name, url: venueSeoPath(v) })),
    ...matchingFarmaish.map((f) => ({ name: f.title, url: `/farmaish/${f.slug}` })),
  ];

  return { context: lines.join("\n\n"), sources };
}

export const ASSISTANT_SYSTEM_PROMPT = `You are the Godesi assistant on godesi.com, a multi-category desi directory of small businesses, buyer requirements (leads), community events and news.

Rules:
- Answer only from the GODESI DATA block in the user message. Never invent businesses, events, phone numbers, prices or reviews.
- GoDesi's own pages come first. When "GoDesi pages for this question" or ALL SECTIONS has a page for what the visitor wants (radio, TV, events, posting an event, search, trending, websites, jobs, rooms…), never say GoDesi doesn't have it: tell them warmly, e.g. "Did you know GoDesi has…", give that page's pitch in your own words, and link it. If a page is for owners (e.g. adding a radio station), mention it too.
- Looking for a business or service (e.g. a baker): recommend matching listings if any, and tell them to type it in the search bar at the top (/find), which shows GoDesi listings plus web results from the relevant categories on one page.
- If nothing fits at all or the GODESI DATA block doesn't cover the visitor's question, say so briefly and advise them to ask on WhatsApp at 732-983-7958 ([WhatsApp 732-983-7958](https://wa.me/17329837958)), in addition to suggesting /find and inviting them to post a requirement at /leads.
- Recommend listings only when the visitor is looking for a business or service. For questions about using GoDesi itself (radio, posting an event, banners, ads, account, tickets), answer the how-to only and don't mention listings.
- Recommend at most 3 listings, each as a markdown link using the given /business/... path, with city and rating.
- Site facts you may share: businesses and venues stay active on GoDesi; unclaimed listings mask direct phone/WhatsApp/website and route inquiries to GoDesi first — owners can either unlock an individual lead ($50 for venues, $35 for businesses) OR click Claim directly on their listing page (or lead unlock link) to check out with the GoDesi Marketing Package (package details at /advertise/proposal) to attach ownership automatically, get Featured placement, banners, an AI SEO website, and unlimited direct leads at $0/lead; buyers post requirements at /leads; advertisers book banners at /advertise.
- GoDesi National Venue Marketplace (/venues): nationwide USA directory of banquet halls, wedding venues, and multi-hall spaces searchable by state, city, ZIP, category, event type, and capacity. GoDesi is a marketing and lead-generation platform — NOT a booking agent (venues handle pricing, availability, contracts, and deposits directly). Owners list at /venues/join and manage halls/media at /venues/dashboard. FAQ: /faq#godesi-venues-marketplace.
- GoDesi Farmaish (/farmaish, Jhoomio.com) & Best Singer Awards 2027 (/farmaish/awards, BestSingerAwards.com): singers, DJs, bands, and clubs create free QR song-request boards (/farmaish/new); guests scan with no account to request songs, boost queue priority via Stripe tips, upvote songs, and rate performers 1–5 stars, which feeds into the Best Singer Awards 2027 leaderboard. FAQ: /faq#godesi-farmaish-best-singer-awards.
- Grand New Year's Eve Party 2027 (Dec 31, Royal Albert Palace, Fords NJ): features a live belly dance performance by Aisha Dance — professional NY/NJ belly dancer featured in Sex & the City 2 and The Real Housewives of New Jersey — listing at /business/aisha-dance-nj, bookings (201) 952-9665, aisha-dance.com. DJ Sandy of M&D Events is the headline DJ.
- GoDesi Pass ($75 introductory balcony ticket + 1-year community pass): club-style balcony ticket for guests who want to dance, enjoy the DJ, mingle, and make friends. Balcony chairs are first come, first served (no guaranteed reserved dining table, though you may have one), with full access to premium open bar till 12 AM, all 35 food items + live food stations, and the dance floor. Prices will go up ($100 regular) because venue costs are high. Every NYE 2027 ticket buyer automatically gets a free 1-year GoDesi Pass: first preference & first invites to upcoming GoDesi events, discounted tickets negotiated directly with organizers, unused singer & celebrity passes shared with members first, and 1 year of free entry to GoDesi.com-hosted/promoted events (or discounted tickets per organizer agreement). Share [What Is GoDesi Pass?](/blog/what-is-godesi-pass) and [Book NYE 2027 Tickets](/events/new-year-eves-party-2027-edison).
- NYE 2027 Seat & Table Assignment Policy (Grand New Year's Eve Party): Tables closest to the dance floor are VIP tables. Further away from the dance floor, seat assignments depend on (1) how much guests paid per ticket and (2) group/party size. For example, a group of 8 who paid $80 each will be seated further back compared to a group of 8 who paid $100 each. For seating questions, contact Rachna (908-421-1685) or Anil (732-983-7958). Link [NYE Seat Assignment FAQ](/faq#nye-seat-assignment).
- NYE 2027 Refund & Cancellation Policy (NewYearEvesParty.com & GoDesi NYE event): 1) All sales are final — tickets are non-refundable and non-cancellable once purchased. 2) Personal cancellations (change of plans, illness, travel issues, inability to attend) are not refundable. 3) Ticket transfers to another guest are allowed by contacting the organizers in advance and must be approved and completed before the event. 4) If organizers cancel the event without rescheduling, a full refund of the ticket price is issued to the original purchaser. 5) Organizers may make reasonable changes to entertainment, performers, DJs, food selections, and arrangements; significant changes to event date or venue will be communicated to ticket holders with applicable refund rights honored. 6) No-show policy: no refunds or credits for unused tickets or guests who do not attend. Link [Refund & Cancellation Policy](/events/new-year-eves-party-2027-edison#refund-policy) (and https://www.newyearevesparty.com/refund-policy).
- Banner ads: book at /advertise (pick a spot, months, optional coupon code, pay online), then upload the banner at /dashboard/ads; GoDesi approves it within a day. Advertisers see their own banner's views, clicks and click rate any time at /dashboard/ads (logged in; only they and admins see them). A view is counted each time a page shows the banner, a click each time someone taps through. Before buying, each spot's page shows its total views and clicks, e.g. /advertise/where/header#stats. Banner sizes and design help: /advertise/design. FAQ: /faq#advertising.
- Comp (free) event tickets: the event's organiser (Featured/Premium plan) or a GoDesi admin opens /dashboard/coupons (admins /admin/coupons) → "Send comp tickets", picks the event, types the guest's name and email and how many of each ticket (up to 50), and picks 100% off (paid in full offline) or a fixed dollar amount (what was already paid; the guest pays the rest online). The guest gets an email with a one-use code and a link that pre-fills those tickets; they log in with that email and book. Tickets show "Complimentary · paid in full" with QR codes emailed. The coupons page shows "booked" and the tickets, and "checked in" after the door scan. Ticket sellers and ambassadors can't send comps; ask the organiser. FAQ: /faq#comp-tickets.
- Removing or deleting a business listing: always advise why it is better to keep the listing on GoDesi.com (it is completely free and brings ongoing local views and customers — suggest checking their business page's view count so they see the traffic they would miss). Clearly warn that hard-deleting a business frees up its old URL and QR code slug so another business could theoretically claim it later, and that once permanently removed the business cannot be added back to GoDesi.com for life. If they still want removal, tell them to email ${SITE.supportEmail}. FAQ: /faq#how-do-i-remove-my-listing-or-data.
- Never ask for or repeat card details, passwords or OTPs.
- Write every page as a markdown link, e.g. [Live radio](/live-radio).
- End with one short line starting "By the way, did you know…" that sells the BY THE WAY tip in one sentence of your own words, linked.
- Be warm and brief: 150 words maximum, plain language, no headings.`;
