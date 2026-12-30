export type NyeMiniBlogPost = {
  slug: string;
  buttonLabel: string;
  badge: string;
  title: string;
  excerpt: string;
  image: string;
  /** Sponsor spotlight tier: platinum renders full-width at top, gold & bronze render in featured rows below. */
  tier?: "platinum" | "gold" | "bronze";
  /** True for top-tier spotlight sponsors so logo & card render noticeably bigger. */
  featured?: boolean;
  /** Optional promotional banner shown inside the article. */
  bannerImage?: string;
  ctaLabel?: string;
  ctaHref?: string;
  publishedAt: string;
  paragraphs: string[];
  namesList?: string[];
};

export const NYE_2027_SUPPORTER_NAMES: string[] = [
  "Ankur Vyas",
  "Jayesh Shah",
  "Mohit Grover",
  "Shailesh Morzaria",
  "Mitul",
  "Saumik Sarkar",
  "Kevin Jasani",
  "Mahipal Komatreddy",
  "Vidhi Shah",
  "Anil Dhotre",
  "Ravi Kumar Rudramuniswamy",
  "Pandit Lakshman Ji",
  "Albert Jasani (Owner, Royal Albert's Palace)",
];

export const NYE_2027_MINI_BLOGS: NyeMiniBlogPost[] = [
  {
    slug: "meridian-oil-and-gas-nye-2027-platinum-sponsor",
    buttonLabel: "Meridian Oil & Gas",
    badge: "Official Platinum Sponsor",
    title: "Thank You Meridian Oil & Gas — Official Platinum Sponsor of NYE 2027!",
    excerpt:
      "Proudly presenting Meridian Oil & Gas (Energy in Motion.) as our Official Platinum Sponsor for the Grand New Year's Eve 2027 Party and GoDesi community network.",
    image: "/banners/meridian/meridian-logo.webp",
    bannerImage: "/banners/meridian/meridian-728x90.webp",
    tier: "platinum",
    featured: true,
    ctaLabel: "Visit Meridian Oil & Gas",
    ctaHref: "https://meridianoilandgas.com",
    publishedAt: "2026-12-25",
    paragraphs: [
      "We are honored to welcome Meridian Oil & Gas, led by Founder & CEO Seshu Ganta, as the Official Platinum Sponsor of the Grand New Year's Eve 2027 Party at Royal Albert's Palace and across GoDesi.com and NewYearEvesParty.com.",
      "Meridian Oil & Gas is a Texas-based onshore oil development company headquartered in McKinney, TX, drilling and operating its own oil wells in LaSalle Parish, Louisiana (3 wells drilled, 16 more planned), acquiring leases in Oklahoma, and evaluating prospects in Texas alongside a 40-year geologist and on-site field operations manager.",
      "Learn more about their onshore energy operations, real wells, and real equipment at meridianoilandgas.com — and connect with Founder Seshu Ganta on GoDesi Elite.",
    ],
  },
  {
    slug: "suhag-jewelers-nye-2027-gold-sponsor",
    buttonLabel: "Suhag Jewelers",
    badge: "Official Gold Sponsor",
    title: "Thank You Suhag Jewelers — Official Gold Sponsor of NYE 2027!",
    excerpt:
      "A heartfelt thank you to Suhag Jewelers on Oak Tree Road, Iselin NJ — our proud Official Gold Sponsor helping bring the Grand New Year's Eve 2027 celebration to life.",
    image: "/banners/suhag/suhag-square.jpg",
    bannerImage: "/banners/suhag/suhag-728x90.png",
    tier: "gold",
    featured: true,
    ctaLabel: "Visit Suhag Jewelers",
    ctaHref: "https://suhagjewelers.com/",
    publishedAt: "2026-12-15",
    paragraphs: [
      "We are deeply grateful to Suhag Jewelers for stepping up as an Official Gold Sponsor of the Grand New Year's Eve 2027 Party at Royal Albert's Palace in Edison, NJ. Their generous support helps make this community celebration bigger, brighter, and more memorable for every family attending.",
      "Located in the heart of Oak Tree Road at 1367 Oak Tree Rd, Iselin, NJ, Suhag Jewelers is renowned across the tri-state area for certified 22KT gold jewelry, 18KT designer diamond pieces, custom bridal sets, and trusted craftsmanship.",
      "Before the New Year's Eve celebrations begin — or anytime you are shopping for weddings, anniversaries, or festive gifts — stop by Suhag Jewelers or explore their collection online at suhagjewelers.com and let them know you saw them on GoDesi and NewYearEvesParty.com!",
    ],
  },
  {
    slug: "ahuja-perfumes-nye-2027-gold-sponsor",
    buttonLabel: "Ahuja Perfumes",
    badge: "Official Gold Sponsor",
    title: "Thank You Ahuja Perfumes (Ahuja Brands) — Official Gold Sponsor of NYE 2027!",
    excerpt:
      "A warm thank you to Ahuja Perfumes / Ahuja Brands (Edison, NJ) — our Official Gold Sponsor bringing luxury Private Line & Majestic Eau De Parfum fragrances to NYE 2027.",
    image: "/banners/ahuja-brands/ahuja-300x250.webp",
    bannerImage: "/banners/ahuja-brands/ahuja-wide-1.webp",
    tier: "gold",
    featured: true,
    ctaLabel: "Explore Ahuja Perfumes",
    ctaHref: "https://ahujabrands.com/",
    publishedAt: "2026-12-25",
    paragraphs: [
      "We are thrilled to recognize Ahuja Perfumes (Ahuja Brands), led by Harman Ahuja in Edison, NJ, as an Official Gold Sponsor of the Grand New Year's Eve 2027 Party at Royal Albert's Palace.",
      "Ahuja Brands crafts signature luxury fragrances — including the Private Line and Majestic Eau De Parfum collections — designed to silence the noise for connoisseurs who appreciate rare essences and lasting depth. Together with GiftExpress.com (est. 2016), they bring over 5,000 genuine brand-name fragrances to customers nationwide.",
      "Explore Ahuja Brands at ahujabrands.com or on GoDesi.com, and look out for their luxury gift hampers and spotlight at our New Year's Eve 2027 Gala!",
    ],
  },
  {
    slug: "anil-aggarwal-nye-2027-gold-sponsor",
    buttonLabel: "Anil Aggarwal (Realtor®)",
    badge: "Official Gold Sponsor",
    title:
      "Thank You Anil Aggarwal (Broker Manager, Realtor® · Vylla Home) — Official Gold Sponsor of NYE 2027!",
    excerpt:
      "Proudly recognizing Anil Aggarwal — Broker Manager & Realtor® with Vylla Home (Iselin, NJ) — as an Official Gold Sponsor of the Grand New Year's Eve 2027 Party.",
    image: "/banners/anil-aggarwal/anil-aggarwal-card.png",
    bannerImage: "/banners/anil-aggarwal/anil-aggarwal-728x90.png",
    tier: "gold",
    featured: true,
    ctaLabel: "Visit Anil Aggarwal's Profile",
    ctaHref: "/business/broker-anil-aggarwal-iselin",
    publishedAt: "2026-12-30",
    paragraphs: [
      "We are proud to recognize Anil Aggarwal — Broker Manager & Realtor® at Vylla Home (Real Estate License #1753579, NMLS #2678719, Life Producer Lic #1687981) — as an Official Gold Sponsor of the Grand New Year's Eve 2027 Party at Royal Albert's Palace.",
      "Based at 1 Austin Ave, Suite C, Iselin, NJ 08830, Anil Aggarwal is a trusted real estate and financial partner across New Jersey — helping families buy, sell, refinance, protect their wealth with life insurance & annuities, and manage rentals through VyllaNJ.com, AnilSellsNJ.com, RefiYourLoans.com, VDoRental.com, FutureFinancePlanning.com, and 401kExposed.com.",
      "Call or WhatsApp Anil Aggarwal directly at (732) 983-7958 or email anil.aggarwal@vylla.com, and visit his GoDesi digital card at godesi.com/business/broker-anil-aggarwal-iselin!",
    ],
  },
  {
    slug: "what-is-godesi-pass",
    buttonLabel: "What Is the $75 GoDesi Pass?",
    badge: "Pass & Perks Guide",
    title: "What Is the $75 GoDesi Pass? Club-Style Balcony Ticket + 1-Year VIP Community Access",
    excerpt:
      "Seeing the $75 GoDesi Pass and wondering what the deal is? Here is everything included on New Year's Eve — plus how every ticket buyer gets 1 year of first-preference invites, negotiated discounts, and shared artist passes.",
    image: "/flyers/nye-2027-balcony-pass-v3.jpg",
    bannerImage: "/venue/big-ball-room/big-ball-room-5.jpg",
    ctaLabel: "Read Full GoDesi Pass Guide",
    ctaHref: "/blog/what-is-godesi-pass",
    publishedAt: "2026-12-18",
    paragraphs: [
      "If you spotted the $75 GoDesi Pass for our Grand New Year's Eve 2027 Party at Royal Albert's Palace and wondered what the deal is — here is the full story. It is our introductory club-style balcony ticket created for guests who love the club vibe: dancing, enjoying the DJ, mingling with the crowd, and making new friends.",
      "With the balcony pass, there are chairs in the balcony area on a first-come, first-served basis so you and your friends can sit together. The only thing not guaranteed is a reserved dining table (you may or may not have a dining table — there is no promise), while you still enjoy everything else: the premium open bar (unlimited liquor until 12 AM), all 35 food items plus live food stations, live entertainment, DJ Sandy, and full dance floor access.",
      "Why is it $75 right now? Venues, food stations, open bar, and production are expensive, so these tickets will go up in price ($100 regular price, and higher at future events). We kept this introductory price accessible so as many people as possible can experience GoDesi's first flagship New Year's Eve celebration.",
      "What is the 1-year GoDesi Pass membership? It is our way of bringing together a community of like-minded, energetic party-goers. Every ticket buyer for NYE 2027 automatically gets a free 1-year GoDesi Pass — which means first preference and first invites to upcoming events, discounted tickets we negotiate directly with event organizers, unused complimentary passes from singers and celebrities shared with pass holders first, and 1 year of free entry to GoDesi.com-hosted/promoted events (or discounted tickets per organizer agreement).",
    ],
  },
  {
    slug: "prakash-parmar-live-singer-nye-2027",
    buttonLabel: "Prakash Parmar (Live Singer)",
    badge: "Live Singer Spotlight",
    title: "Singing Live for Us: Prakash Parmar at NYE 2027!",
    excerpt:
      "Get ready for an unforgettable live Bollywood vocal performance! Huge credit and thank you to acclaimed singer Prakash Parmar for performing live at our Grand New Year's Eve Party.",
    image: "/events/speakers/prakash-parmar.jpg",
    bannerImage: "/banners/prakash-parmar/prakash-parmar-728x90.png",
    ctaLabel: "Book or Listen to Prakash Parmar",
    ctaHref: "https://www.prakashparmar.net/",
    publishedAt: "2026-12-15",
    paragraphs: [
      "What makes a New Year's Eve celebration truly electric? Live music that brings the entire ballroom to its feet! We are proud to give special credit and a big thank you to Prakash Parmar, who is singing live for us at the Grand New Year's Eve 2027 Party at Royal Albert's Palace.",
      "Known across New Jersey and the tri-state area for his soulful voice, Bollywood classics, Sufi hits, Garba energy, and live Desi band concerts, Prakash Parmar turns every celebration into a concert-level experience.",
      "Planning a wedding, sangeet, reception, anniversary, or community gala in 2027? Support our featured artist and book Prakash Parmar & Desi Live Band at prakashparmar.net.",
    ],
  },
  {
    slug: "thank-you-nye-2027-supporters-and-guests",
    buttonLabel: "Thank You — All Supporters",
    badge: "Community Thank You",
    title: "Thank You to Our NYE 2027 Supporters & Early Ticket Buyers!",
    excerpt:
      "A big, heartfelt thank you to every single guest and family who already secured their seats and supported our Grand New Year's Eve 2027 celebration.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "Get Your NYE 2027 Tickets",
    ctaHref: "/events/new-year-eves-party-2027-edison",
    publishedAt: "2026-12-15",
    paragraphs: [
      "Our Grand New Year's Eve 2027 Party at Royal Albert's Palace is built by and for our community. We want to pause and say a warm, genuine thank you to every person who has already joined in and supported the event!",
      "Here are the wonderful community members and early supporters who have already reserved their spots to ring in 2027 together:",
      "Thank you for believing in our celebration and bringing your friends and family along. We can't wait to celebrate with all of you on December 31st!",
    ],
    namesList: NYE_2027_SUPPORTER_NAMES,
  },
  {
    slug: "virani-jewelers-nye-2027-sponsor",
    buttonLabel: "Virani Jewelers",
    badge: "Official Bronze Sponsor",
    title: "Thank You Virani Jewelers — Official NYE 2027 Bronze Sponsor",
    excerpt:
      "Thank you to Virani Jewelers on Oak Tree Road, Iselin NJ — Official Bronze Sponsor of the New Year's Eve 2027 celebration.",
    image: "/images/wall/virani-jewelers.jpg",
    tier: "bronze",
    featured: true,
    ctaLabel: "Visit Virani Jewelers",
    ctaHref: "https://viranijewelers.com/",
    publishedAt: "2026-12-15",
    paragraphs: [
      "We extend a warm thank you to Virani Jewelers for partnering with us as an Official Bronze Sponsor of the GoDesi & NewYearEvesParty.com New Year's Eve 2027 celebration.",
      "Celebrated for their exquisite 22K gold and bridal jewelry collections on Oak Tree Road in Iselin, NJ, Virani Jewelers continues to be a proud pillar of our local South Asian business community.",
    ],
  },
  {
    slug: "shree-hari-entertainment-nye-2027",
    buttonLabel: "Shree Hari Entertainment",
    badge: "Partner Spotlight",
    title: "Thank You Shree Hari Entertainment — Bringing the Energy to NYE 2027",
    excerpt:
      "A big shoutout to Shree Hari Entertainment for partnering with us to deliver unforgettable sound, lighting, and festive vibes for New Year's Eve 2027.",
    image: "/events/speakers/prakash-parmar.jpg",
    ctaLabel: "Explore NYE 2027 Event",
    ctaHref: "/events/new-year-eves-party-2027-edison",
    publishedAt: "2026-12-15",
    paragraphs: [
      "Thank you to Shree Hari Entertainment for supporting our Grand New Year's Eve 2027 celebration at Royal Albert's Palace.",
      "Their passion for South Asian entertainment and community gatherings helps keep the dance floor packed all night long.",
    ],
  },
  {
    slug: "agrawal-samaj-usa-nye-2027",
    buttonLabel: "Agrawal Samaj USA",
    badge: "Community Partner",
    title: "Thank You Agrawal Samaj USA — Community Partner for NYE 2027",
    excerpt:
      "We are proud to recognize Agrawal Samaj USA for supporting our New Year's Eve 2027 family celebration in Edison, NJ.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "View Event Details",
    ctaHref: "/events/new-year-eves-party-2027-edison",
    publishedAt: "2026-12-15",
    paragraphs: [
      "A sincere thank you to Agrawal Samaj USA for standing with us as a community partner for the Grand New Year's Eve 2027 celebration.",
      "Together, we are bringing families, friends, and local leaders together for a joyful start to 2027.",
    ],
  },
  {
    slug: "md-events-dj-sandy-nye-2027",
    buttonLabel: "M&D Events & DJ Sandy",
    badge: "Music & Events",
    title: "Thank You M&D Events & DJ Sandy — NYE 2027 Entertainment",
    excerpt:
      "Big thanks to M&D Events and DJ Sandy for bringing non-stop Bollywood, Bhangra, and Top-40 beats to our New Year's Eve 2027 ballroom.",
    image: "/events/speakers/prakash-parmar.jpg",
    ctaLabel: "Reserve Your Seats",
    ctaHref: "/events/new-year-eves-party-2027-edison",
    publishedAt: "2026-12-15",
    paragraphs: [
      "Thank you to M&D Events and DJ Sandy for joining our NYE 2027 entertainment lineup and helping spread the word across New Jersey.",
      "Expect high-energy Bollywood, Bhangra, Garba fusion, and Top-40 countdown mixes from start to finish!",
    ],
  },
  {
    slug: "broker-anil-aggarwal-anilsellsnj-nye-2027-silver-supporter",
    buttonLabel: "Broker Anil Aggarwal (anilsellsnj.com)",
    badge: "Silver Supporter",
    title: "Thank You Broker Anil Aggarwal (anilsellsnj.com) — Silver Supporter of NYE 2027",
    excerpt:
      "Thank you to licensed New Jersey real estate broker Anil Aggarwal (anilsellsnj.com) for supporting the Grand New Year's Eve 2027 celebration as a Silver Supporter.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "Visit anilsellsnj.com",
    ctaHref: "https://anilsellsnj.com/",
    publishedAt: "2026-12-20",
    paragraphs: [
      "We are proud to thank Broker Anil Aggarwal (anilsellsnj.com) for supporting the Grand New Year's Eve 2027 Party at Royal Albert's Palace as a Silver Supporter.",
      "Serving home buyers, sellers, and real estate investors across New Jersey, Anil Aggarwal provides hands-on brokerage guidance, home selling options, and local NJ market insights at anilsellsnj.com.",
    ],
  },
  {
    slug: "refiyourloans-nye-2027-silver-supporter",
    buttonLabel: "RefiYourLoans.com",
    badge: "Silver Supporter",
    title: "Thank You RefiYourLoans.com — Silver Supporter of NYE 2027",
    excerpt:
      "Thank you to RefiYourLoans.com for standing with our community as a Silver Supporter of the Grand New Year's Eve 2027 celebration.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "Visit RefiYourLoans.com",
    ctaHref: "https://refiyourloans.com/",
    publishedAt: "2026-12-20",
    paragraphs: [
      "A warm thank you to RefiYourLoans.com for supporting the Grand New Year's Eve 2027 Party in Edison, NJ as a Silver Supporter.",
      "Explore mortgage refinancing and home loan options designed to help homeowners compare rates and plan smarter financing at refiyourloans.com.",
    ],
  },
  {
    slug: "futurefinanceplanning-nye-2027-silver-supporter",
    buttonLabel: "FutureFinancePlanning.com",
    badge: "Silver Supporter",
    title: "Thank You FutureFinancePlanning.com — Silver Supporter of NYE 2027",
    excerpt:
      "Thank you to FutureFinancePlanning.com for supporting the Grand New Year's Eve 2027 celebration as a Silver Supporter.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "Visit FutureFinancePlanning.com",
    ctaHref: "https://futurefinanceplanning.com/",
    publishedAt: "2026-12-20",
    paragraphs: [
      "We extend a sincere thank you to FutureFinancePlanning.com for supporting our Grand New Year's Eve 2027 celebration as a Silver Supporter.",
      "FutureFinancePlanning.com shares practical personal finance and long-term planning guidance to help families prepare confidently for the years ahead.",
    ],
  },
  {
    slug: "njfind-nye-2027-silver-supporter",
    buttonLabel: "NJFind.com",
    badge: "Silver Supporter",
    title: "Thank You NJFind.com — Silver Supporter of NYE 2027",
    excerpt:
      "Thank you to NJFind.com for supporting our New Jersey community as a Silver Supporter of the Grand New Year's Eve 2027 celebration.",
    image: "/banners/suhag/suhag-320x100.png",
    ctaLabel: "Visit NJFind.com",
    ctaHref: "https://njfind.com/",
    publishedAt: "2026-12-20",
    paragraphs: [
      "Thank you to NJFind.com for supporting the Grand New Year's Eve 2027 Party at Royal Albert's Palace as a Silver Supporter.",
      "Discover local New Jersey services, listings, and community resources at njfind.com.",
    ],
  },
  {
    slug: "karaoke-fun-club-toms-river-nye-2027-supporter",
    buttonLabel: "Karaoke Fun Club — Toms River, NJ",
    badge: "Community Supporter",
    title: "Thank You Karaoke Fun Club of Toms River, NJ (KFC) — Community Supporter of NYE 2027!",
    excerpt:
      "A warm thank you to Karaoke Fun Club of Toms River, NJ — led by President Annette and Vice President Ankur — for supporting the Grand New Year's Eve 2027 celebration!",
    image: "/images/supporters/kfc-karaoke-fun-club.jpg",
    bannerImage: "/images/supporters/kfc-karaoke-fun-club.jpg",
    ctaLabel: "Visit Karaoke Fun Club on GoDesi",
    ctaHref: "/clubs/karaoke-fun-club-toms-river",
    publishedAt: "2026-12-27",
    paragraphs: [
      "We are thrilled to welcome Karaoke Fun Club of Toms River, NJ (KFC) — 'One Club, One Family, Endless Fun!' — as an official Community Supporter of the Grand New Year's Eve 2027 Party at Royal Albert's Palace!",
      "Led by Annette (President, (732) 814-7775) and Ankur (Vice President, (732) 581-1878), Karaoke Fun Club brings people together for fun karaoke sessions, solo & duet performances, Bollywood & English songs, friendship, music, and a welcoming community for everyone.",
      "Explore their club page on GoDesi at godesi.com/clubs/karaoke-fun-club-toms-river and come sing with them!",
    ],
  },
  {
    slug: "albert-jasani-royal-alberts-palace-nye-2027-supporter",
    buttonLabel: "Albert Jasani — Royal Albert's Palace",
    badge: "Venue Partner & Supporter",
    title: "Thank You Albert Jasani (Owner, Royal Albert's Palace) — Supporter of NYE 2027!",
    excerpt:
      "A warm thank you to Albert Jasani, Owner of Royal Albert's Palace in Fords, NJ and GoDesi Elite member, for supporting the Grand New Year's Eve 2027 celebration!",
    image: "/images/business/house-royalalbertpalace-logo.png",
    ctaLabel: "View Albert Jasani on GoDesi",
    ctaHref: "/albert-jasani",
    publishedAt: "2026-12-30",
    paragraphs: [
      "We extend a warm thank you to Albert Jasani, Owner of Royal Albert's Palace in Fords, NJ and honored GoDesi Elite member, for supporting the Grand New Year's Eve 2027 Party!",
      "Since opening Royal Albert's Palace in 2000, Albert Jasani has built one of the tri-state area's premier South Asian banquet and grand ballroom venues — hosting weddings, galas, and community celebrations for over 25 years.",
      "Beyond hospitality, Albert serves as Vice President of Owner Relations & Procurement on the MHO Franchisee Advisory Board and Chairman of the NJNEOA Civilian Advisory Board, and has been recognized for three decades of community leadership and philanthropy.",
    ],
  },
];

export function getNyeMiniBlogBySlug(postSlug: string) {
  return NYE_2027_MINI_BLOGS.find((p) => p.slug === postSlug) ?? null;
}
