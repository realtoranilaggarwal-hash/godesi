import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";

export async function uniqueBlogSlug(title: string) {
  const base = slugify(title).slice(0, 70) || "post";
  let slug = base;
  for (let attempt = 2; await db.blogPost.findUnique({ where: { slug } }); attempt += 1) {
    slug = `${base}-${attempt}`;
  }
  return slug;
}

/**
 * Posts are plain text; blank lines separate paragraphs, "- " makes a bullet and
 * a line of "![caption](/path.png)" becomes a screenshot.
 */
export function blogBlocks(body: string) {
  return body
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n").map((line) => line.trim());
      const video = block.match(/^!\[video:([^\]]*)\]\(([^)\s]+)\)$/);
      if (video) {
        return {
          type: "video" as const,
          caption: video[1],
          src: video[2],
        };
      }
      const image = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (image) {
        return {
          type: "image" as const,
          caption: image[1],
          src: image[2],
        };
      }
      const bullets = lines.every((line) => line.startsWith("- "));
      return bullets
        ? { type: "list" as const, items: lines.map((line) => line.slice(2)) }
        : { type: "text" as const, text: block };
    });
}

export function blogSummary(post: { excerpt: string | null; body: string }) {
  return post.excerpt ?? `${post.body.replace(/\s+/g, " ").slice(0, 157)}…`;
}

export type StaticBlogPost = {
  id: string;
  slug: string;
  kind: "POST" | "UPDATE";
  title: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  tags: string[];
  publishedAt: Date;
  author: { name: string };
};

export const STATIC_BLOG_POSTS: StaticBlogPost[] = [
  {
    id: "static-thank-you-nye-2027-ds-photography-md-events-sponsors",
    slug: "thank-you-nye-2027-ds-photography-md-events-sponsors",
    kind: "POST",
    title:
      "Thank You to Our NYE 2027 Partners, Sponsors & 900+ Guests — DS Photography, M&D Events, Ahuja Perfumes, Suhag Jewelers & Meridian Oil & Gas",
    excerpt:
      "A heartfelt thank you to DS Photography & Videography (Shreya & Dip), M&D Events, Meridian Oil & Gas (Seshu Ganta), Suhag Jewelers, Ahuja Perfumes, Royal Albert's Palace, and 900+ guests who made our Grand New Year's Eve Party 2027 unforgettable.",
    coverUrl: "/banners/realtor-anil-wall-1000x200.webp",
    tags: [
      "nye-2027",
      "thank-you",
      "ds-photography",
      "md-events",
      "meridian-oil-and-gas",
      "suhag-jewelers",
      "ahuja-perfumes",
      "godesi-events",
    ],
    publishedAt: new Date("2027-01-02T06:00:00Z"),
    author: {
      name: "Anil Aggarwal & the GoDesi.com Team",
    },
    body: `![video:Watch the Full NYE 2027 Live Show Replay by DS Photography & Videography](https://www.youtube.com/live/dtyIfXkWEZ8?is=ZwHik82jejhfooKp)

What an unforgettable way to welcome 2027! Over 900+ organic, paid community guests packed the Royal Albert's Palace Big Ball Room in New Jersey for our Grand New Year's Eve Party 2027 — filled with music, dancing, family warmth, and real human connection.

An event of this scale only happens when extraordinary partners, sponsors, and community leaders come together. From the bottom of our hearts, thank you to everyone who made the night shine:

- DS Photography & Videography (Shreya, Dip & Team): Thank you for capturing every smile, dance floor moment, and the full YouTube Live broadcast so families can relive the night forever! Connect with them on GoDesi at https://godesi.com/business/ds-photography-videography-clifton or https://www.dsphotovideo.com/
- M&D Events: A huge thank you to the M&D Events team for bringing unstoppable production energy and helping keep the ballroom electric all night long! More highlight videos from M&D Events are coming right here soon. Connect with M&D Events on GoDesi at https://godesi.com/business/md-events
- Meridian Oil & Gas (Official Platinum Sponsor — Founder & CEO Seshu Ganta): Thank you, Seshu Ganta, for joining us in person and championing our community as our Official Platinum Sponsor! Learn more at https://godesi.com/business/meridian-oil-and-gas-mckinney and https://meridianoilandgas.com
- Suhag Jewelers (Official Gold Sponsor): Thank you to the Suhag Jewelers family on Oak Tree Road, Iselin NJ for coming out and supporting our Grand NYE 2027 celebration! (Next time you can't miss the belly dance — we're saving you front-row seats!) Visit https://godesi.com/business/suhag-jewelers-iselin and https://suhagjewelers.com/
- Ahuja Perfumes / Ahuja Brands (Official Gold Sponsor — Harman Ahuja): Thank you for bringing luxury fragrances, gift hampers, and tremendous support to our community gala! Explore Ahuja Brands at https://godesi.com/business/ahuja-brands-edison and https://ahujabrands.com
- Royal Albert's Palace (Albert Jasani & Team): Thank you for hosting 900+ guests with incredible hospitality in the Big Ball Room! Visit https://godesi.com/business/royal-albert-palace-fords

Relive the Night — Photos, Live Replay & Community Videos:

- Browse & download all official NYE 2027 photos: https://godesi.com/photos/nye-2027
- Watch the full YouTube Live Show replay: https://www.youtube.com/live/dtyIfXkWEZ8?is=ZwHik82jejhfooKp
- Add your own YouTube clips & Shorts to our collaborative playlist: https://www.youtube.com/playlist?list=PLEkVYwxbudfA&jct=Jjj8NavxypEBIDWnhmRr-w
- Upload your phone pictures (attendees only) to our shared Google Photos album: https://photos.app.goo.gl/VZHHn6JxF3TncsZe9
- Join our Facebook Group for ongoing party updates, photos & community events: https://www.facebook.com/share/g/1BJ6UunmQt/?mibextid=wwXIfr

How You Can Support Us:

If you loved celebrating with us, the best way to support our community is to leave a quick Google Review (https://g.page/r/CfMWuHqC-2KdEAE/review) and share https://godesi.com with your friends, family, and local business owners!

Thank you once again for being part of the GoDesi.com family — whenever we launch our next celebration, you will always be our Special VIP Guest!

— Anil & Rachna Aggarwal · GoDesi.com (732-983-7958)`,
  },
  {
    id: "static-realtor-anil-aggarwal-community-over-billboards-nye-2027",
    slug: "realtor-anil-aggarwal-community-over-billboards-nye-2027",
    kind: "POST",
    title:
      "Why Realtor Anil Aggarwal Is Choosing Community Over Billboards: Investing in People, Relationships and the Future",
    excerpt:
      "As promoter of our sold-out New Year's Eve Party at Royal Albert Palace, NJ, here is why I do it: Stop Buying Eyeballs. Start Building Relationships — investing in GoDesi.com, families, and community partnerships.",
    coverUrl: "/banners/realtor-anil-wall-1000x200.webp",
    tags: [
      "anil-aggarwal",
      "realtor-anil",
      "nye-2027",
      "nye-promoter",
      "sponsor",
      "godesi-elite",
      "nj-real-estate",
    ],
    publishedAt: new Date("2026-12-27T16:30:00Z"),
    author: {
      name: "Anil Aggarwal — Promoter of New Year's Eve Party & Realtor®, Broker Manager",
    },
    body: `![video:Watch Realtor Anil Aggarwal — Why I Host Our New Year's Eve Celebration](https://youtube.com/shorts/DEa15xfaqLA)

Stop Buying Eyeballs. Start Building Relationships.

In today’s competitive business world, companies spend thousands of dollars on billboards, newspaper advertisements, digital ads and marketing campaigns. But there is one thing traditional advertising often cannot buy: a genuine human connection.

I am Anil Aggarwal, Realtor®, Broker Manager, Mortgage Loan Officer and Life Insurance professional. Over the years, I have learned one important lesson:

People don’t just do business with companies. People do business with people they trust.

That is why I have decided to take a different approach.

Instead of spending all my marketing dollars on traditional advertising, I want to invest in people, communities, relationships and opportunities that bring families and businesses together.

My Investment Is Not Just in Advertising. It Is in Our Community.

This philosophy is one of the reasons behind my investment in GoDesi.com.

GoDesi.com is growing into a social networking, business discovery, events and affiliate marketing platform designed to connect businesses with the South Asian community and beyond.

Our vision is simple:

- Help small businesses get discovered.
- Give business owners affordable marketing opportunities.
- Connect customers with trusted local businesses.
- Create networking opportunities.
- Use technology to multiply opportunities while keeping the human touch alive.

We believe businesses should not have to spend a fortune with big advertising companies just to get noticed.

Sometimes, one genuine introduction, one trusted recommendation or one meaningful relationship can be worth more than thousands of billboard impressions.

Human Touch Meets High Technology: The New Year’s Eve Celebration

Another example of this philosophy is our annual New Year’s Eve celebration at Royal Albert Palace in New Jersey.

What started as a small gathering of just five families and approximately 20 people has grown into a major community celebration.

Today, families invite families. Friends introduce friends. People return year after year, and our community continues to grow.

Our celebration has attracted guests traveling from Dubai, Texas, Canada and different parts of the United States to come together in New Jersey.

This is not just about music, food, dancing and entertainment.

It is about creating a place where people meet new families, reconnect with old friends and feel that they belong.

We are building something bigger than a party. We are building a community.

This year’s celebration has reached SOLD-OUT status, demonstrating the power of personal relationships and community networking.

It is also a reflection of what I call:

Human Touch + High Technology = Bigger Opportunities.

Through GoDesi.com, we are combining online visibility with real-world networking.

My Message to Every Business Owner

If you own a restaurant, jewelry store, insurance agency, real estate company, security company, event business, professional service or any other local business, I want to share one thought with you.

Before spending thousands of dollars on another billboard or an advertising campaign where customers may never meet you personally, think about investing in relationships.

Ask yourself:

- Who is introducing my business to potential customers?
- Who is helping me build credibility?
- Where can I meet people who can become long-term customers?
- How can I connect my online marketing with real-world networking?

That is where I believe GoDesi.com and community partnerships can make a difference.

I want to encourage more business owners to become part of this growing ecosystem.

Rather than simply selling advertising, my goal is to create partnerships where businesses, families and communities grow together.

Why Work With Anil Aggarwal?

My professional philosophy is simple: I want to be more than someone who completes a transaction.

Whether you are purchasing your first home, selling an existing property, exploring investment opportunities, refinancing a mortgage or looking for insurance solutions, I believe in helping you understand your options and building a relationship that lasts beyond the transaction.

My services include:

- Residential real estate buying and selling.
- Home purchase and investment guidance.
- Mortgage and refinancing solutions.
- Life insurance solutions.
- Business networking and marketing opportunities through GoDesi.com.

I bring together real estate, financial services, technology, marketing and community networking under one relationship-driven approach.

One connection. Multiple opportunities. A relationship beyond business.

An Invitation to Join the Movement

If you are a business owner looking to grow, a family looking to connect with other families, or a professional looking to expand your network, I invite you to become part of this journey.

Visit:

- https://godesi.com – Discover businesses, events and networking opportunities.
- https://AnilSellsNJ.com – Connect with Realtor Anil Aggarwal.
- https://NewYearEvesParty.com – Discover our community celebration.

Let’s stop thinking only about how much money we spend on advertising.

Let’s start thinking about how many relationships we build, how many businesses we help and how many families we bring together.

Because at the end of the day, billboards may give you visibility, but relationships can give you a lifetime of opportunities.

I am Anil Aggarwal. I believe in doing business with a human touch, powered by high technology.

And I invite you to be part of it.

Your business deserves more than an advertisement. It deserves a connection.

Contact Realtor Anil Aggarwal
Call: 732-877-8585
Email: anil.aggarwal@vylla.com
Website: https://AnilSellsNJ.com
Community & Business Platform: https://godesi.com/realtor

Let’s grow together. Let’s give back. Let’s build a stronger community.`,
  },
  {
    id: "static-meridian-oil-and-gas-platinum-sponsor-nye-2027",
    slug: "meridian-oil-and-gas-platinum-sponsor-nye-2027",
    kind: "POST",
    title:
      "GoDesi.com Welcomes Meridian Oil & Gas and Seshu Ganta — Official Platinum Sponsor of Our Grand New Year's Eve Party",
    excerpt:
      "GoDesi.com is proud to welcome Meridian Oil & Gas, LLC and its Founder & CEO, Seshu Ganta, as the Official Platinum Sponsor of our Grand New Year's Eve Party at the Royal Albert Palace Ballroom, Fords, NJ.",
    coverUrl: "/banners/meridian/meridian-stacked-logo.png",
    tags: [
      "meridian-oil-and-gas",
      "seshu-ganta",
      "platinum-sponsor",
      "nye-2027",
      "godesi-elite",
    ],
    publishedAt: new Date("2026-12-27T03:00:00Z"),
    author: { name: "Team GoDesi.com — Anil & Rachna Aggarwal" },
    body: `GoDesi.com is proud to welcome Meridian Oil & Gas, LLC and its Founder & CEO, Seshu Ganta, as the Official Platinum Sponsor of our Grand New Year's Eve Party at the Royal Albert Palace Ballroom, Fords, New Jersey.

![video:Meridian Oil & Gas — Official Platinum Sponsor Explainer](/videos/meridian-oil-gas-explainer.mp4)

We sincerely appreciate Seshu and the Meridian team for supporting our community and helping make this celebration a grand success for our families. Their support reflects the true GoDesi spirit — successful Desi professionals coming together, supporting one another, and building stronger opportunities for our community.

About Meridian Oil & Gas

Meridian Oil & Gas puts American oil to work — exploration, drilling, and production, managed from lease to production, start to finish. The team studies the geology, secures leases, plans budgets, oversees drilling and completion, and carries each well into production.

Members of the Meridian team have drilled 2,000+ horizontal wells, with activity across Texas, Oklahoma, and Louisiana, California under evaluation for 2027, and 100+ wells planned. Every prospect is reviewed by more than one geologist, and most leases are backed by well data or 3D seismic.

Current projects include the Louisiana Three Deep Well Drilling Program in LaSalle Parish, where all three wells are drilled and oil has started producing; a Louisiana shallow-well program and an Oklahoma horizontal well in the Oswego formation, both in progress for Q1 2027; and Bakersfield, Kern County, California, currently under evaluation.

Founder & CEO Seshu Ganta leads prospect selection, project budgets, and partnerships, bringing 15+ years of data-driven discipline from technology.

As Meridian says: "Drill Down Your Taxes. Pump Up Your Income." U.S. tax law may allow deductions for drilling costs, and when wells produce, oil sales could bring income again and again. Not just a number on a screen — real wells and real oil, here in America.

Learn more: Scan the QR code in our video, or visit Meridian Oil & Gas on GoDesi.com at https://godesi.com/business/meridian-oil-and-gas-mckinney and Seshu Ganta's GoDesi Elite profile at https://godesi.com/desi-elite/seshu-ganta-meridian-oil-and-gas. You can also reach Seshu on WhatsApp at +1 732-429-6629 or email sales@meridianoilandgas.com.

Thank you, Seshu Ganta and Meridian Oil & Gas, for believing in GoDesi.com and standing with our community. We are honored to celebrate the New Year with you.

— Team GoDesi.com, Anil & Rachna Aggarwal

Disclaimer: This post is for general information and education only. It is not a public solicitation, an offer to sell, or a solicitation to buy any security. Any offer is made only through official offering documents to investors who qualify under the law. Investments involve risk, including loss of capital. Income and tax benefits are not guaranteed and depend on your own situation — please ask your own tax and legal advisors.`,
  },
  {
    id: "static-godesi-farmaish-jhoomio-best-singer-awards-2027",
    slug: "godesi-farmaish-jhoomio-best-singer-awards-2027",
    kind: "POST",
    title:
      "Introducing GoDesi Farmaish, Jhoomio.com & the Best Singer Awards 2027",
    excerpt:
      "Hey, are you a singer, DJ, band, or singing club? GoDesi.com just launched GoDesi Farmaish (Jhoomio.com) — live QR song requests, Stripe tip priority, crowd voting, linkable venue pages, and the official Best Singer Awards 2027 leaderboard.",
    coverUrl: "/banners/jhoomio-farmaish-awards-hero.jpg",
    tags: [
      "farmaish",
      "jhoomio",
      "best-singer-awards-2027",
      "singers",
      "djs",
      "singing-clubs",
    ],
    publishedAt: new Date("2026-12-22T19:45:00Z"),
    author: { name: "GoDesi Team" },
    body: `Hey, are you a singer, DJ, live band, or singing club organizer? Today we launched a brand-new live music ecosystem on GoDesi.com — combining GoDesi Farmaish (Jhoomio.com), GoDesi Clubs, GoDesi Venues, and the official Best Singer Awards 2027 (BestSingerAwards.com)!

![Jhoomio & GoDesi Farmaish — Scan, Request, Vote, Tip & Best Singer Awards 2027](/banners/jhoomio-farmaish-awards-hero.jpg)

Whether you perform at weddings, banquet halls, restaurants, community galas, or karaoke & singing club nights, GoDesi Farmaish turns every live show into an interactive audience experience — with zero app download and zero login required for guests.

1. GoDesi Farmaish & Jhoomio.com — Instant Live Song Request Boards & QR Codes

Any singer, DJ, band, or GoDesi Singing Club can create a live Farmaish board in seconds at https://godesi.com/farmaish/new (also accessible via Jhoomio.com) and download a print-ready 720×720 PNG QR code for tables, flyers, or the stage LED screen.

- Instant Guest Requests: Guests scan your QR code from their phone (no account needed) and submit a song title, artist, and personal dedication.
- Stripe Tip Priority Queue: Guests can optionally tip via Stripe ($5, $10, $20, $50, or custom) to boost their song straight to the top of your queue — or chip in to boost a song already requested.
- Crowd Voting ("More Votes, More Singing"): Other guests can upvote songs in the live queue so you always know which song the room wants to hear next. Queue order automatically sorts by highest confirmed tip, then most crowd votes.
- Performer Stage Controls: Tap Now Singing, Done, or Skip right from your phone, pause/reopen requests anytime, and track gross tips, optional platform fee, and net earnings in real time.

2. Connected Directly to GoDesi Singing Clubs & Linkable Venue Pages

Live music happens at real community venues and clubs, so we wired Farmaish straight into GoDesi's existing Club and Venue directories:

- Pick or Auto-Create a GoDesi Venue Page: When creating a Farmaish board, performers can pick any existing GoDesi Venue (like Royal Albert's Palace or local banquet halls & restaurants) or enter a new venue + city to automatically create its dedicated /venues/[slug] page.
- Bidirectional Links: Every Farmaish board links directly to its Venue page and Club page, and every GoDesi Venue & Club page displays live Farmaish sessions happening there with a one-click Live Farmaish (QR) launch button.

3. Announcing the Best Singer Awards 2027 (BestSingerAwards.com)

Every time guests scan your QR code, upvote songs, and leave verified 1–5★ live ratings on your Farmaish board, those scores automatically roll up to our official Best Singer Awards Leaderboard at https://godesi.com/farmaish/awards (BestSingerAwards.com)!

- Fair, Transparent Rankings: Performers need at least 3 verified audience ratings to qualify for the official trophy, and standings use a Bayesian-weighted star rating plus crowd votes and total live gigs — so one single vote can never outrank a performer who consistently delights live crowds.
- Multiple Award Categories: Singers / Vocalists, DJs / Remix Artists, Live Bands / Ghazals, and Singing / Karaoke Clubs.
- Year-End Recognition: Top qualified singers and performers will be spotlighted and honored at GoDesi's Year-End Best Singer Awards 2027 celebration!

How to Get Started Free Today

- Explore live boards: https://godesi.com/farmaish (Jhoomio.com)
- Create your free Farmaish QR board: https://godesi.com/farmaish/new
- Check the Best Singer Awards 2027 leaderboard: https://godesi.com/farmaish/awards (BestSingerAwards.com)
- Browse GoDesi Singing Clubs & Venues: https://godesi.com/clubs and https://godesi.com/venues

If you are a singer, DJ, musician, or run a local singing club, create your free board today, put your QR code on stage at your next event, and let your fans vote you onto the Best Singer Awards 2027 leaderboard!`,
  },
  {
    id: "static-suhag-jewelers-official-gold-sponsor-nye-2027",
    slug: "suhag-jewelers-official-gold-sponsor-nye-2027",
    kind: "POST",
    title: "Suhag Jewelers on Oak Tree Road: Official Gold Sponsor of GoDesi NYE 2027",
    excerpt:
      "Meet Suhag Jewelers (1367 Oak Tree Road, Iselin, NJ) — Oak Tree Road's trusted destination for 22KT gold, certified diamonds, and custom bridal jewelry, and proud Official Gold Sponsor of the Grand New Year's Eve 2027 Party.",
    coverUrl: "/banners/suhag/suhag-square.jpg",
    tags: ["suhag-jewelers", "oak-tree-road", "iselin-nj", "nye-2027", "gold-jewelry"],
    publishedAt: new Date("2026-12-21T21:00:00Z"),
    author: { name: "GoDesi Team" },
    body: `When families across New Jersey and the tri-state area shop for 22KT gold, certified diamonds, or heirloom bridal sets on Oak Tree Road, one name stands out for craftsmanship and trust: Suhag Jewelers.

We are proud to welcome Suhag Jewelers as an Official Gold Sponsor of the GoDesi.com Grand New Year's Eve 2027 Party at Royal Albert's Palace in Edison/Fords, NJ!

![Suhag Jewelers — 22KT Gold & Diamonds Jewelry, 1367 Oak Tree Road, Iselin, NJ 08830](/banners/suhag/suhag-square.jpg)

Why Tri-State Families Trust Suhag Jewelers

- Certified 22KT Gold Jewelry: Traditional and contemporary necklaces, bangles, mangalsutras, chains, and festive collections crafted with precision.
- 18KT & Designer Diamond Pieces: Elegant bridal sets, engagement rings, earrings, and everyday diamond jewelry designed to last generations.
- Custom Bridal & Family Consultations: Personalized service right in the heart of Little India on Oak Tree Road so you can select or customize pieces for weddings, engagements, anniversaries, and holiday gifting.
- Shop In-Store or Online: Browse collections online at https://www.suhagjewelers.com or visit the showroom in Iselin, NJ.

Celebrating Community Together at NYE 2027

Suhag Jewelers is partnering with GoDesi across our entire 27-site community network for a full year and will be prominently featured on the big LED screen, venue standees, and event showcase during the Grand New Year's Eve 2027 celebration on Thursday, December 31, 2026 at Royal Albert's Palace (featuring live singer Prakash Parmar, 35 food items + live food stations, premium open bar until midnight, and live DJs).

Visit Suhag Jewelers Today

- Showroom: 1367 Oak Tree Road, Iselin, NJ 08830
- Phone: (732) 283-1200
- Website: https://www.suhagjewelers.com
- GoDesi Business Profile: https://godesi.com/business/suhag-jewelers-iselin

Stop by their Oak Tree Road showroom before the New Year's Eve celebrations or explore their collection online — and let them know you saw them on GoDesi.com and NewYearEvesParty.com!`,
  },
  {
    id: "static-what-is-godesi-pass",
    slug: "what-is-godesi-pass",
    kind: "POST",
    title: "What Is the $75 GoDesi Pass? Club-Style Balcony Ticket + 1-Year VIP Community Access",
    excerpt:
      "Seeing the $75 GoDesi Pass and wondering what the deal is? Here is everything included on New Year's Eve — plus how every ticket buyer gets 1 year of first-preference invites, negotiated discounts, and shared artist passes.",
    coverUrl: "/flyers/nye-2027-balcony-pass-v3.jpg",
    tags: ["godesi-pass", "nye-2027", "events", "edison-nj"],
    publishedAt: new Date("2026-12-18T16:00:00Z"),
    author: { name: "GoDesi Team" },
    body: `If you spotted the $75 GoDesi Pass for our Grand New Year's Eve 2027 Party at Royal Albert's Palace and wondered, "Wait — what is this deal?" — here is the full story. No catch: it is our introductory club-style ticket designed to bring together fun, energetic, like-minded party-goers and give you a real feel for GoDesi events.

1. Built for people who love the club vibe

The $75 GoDesi Pass is made for guests who come to dance, enjoy the DJ, mingle with the crowd, and make new friends rather than sitting at a formal dining table all night.

![Royal Albert's Palace Big Ball Room — central dance floor, grand chandeliers, dining tables below, and the wrap-around balcony overlooking the party](/venue/big-ball-room/big-ball-room-1.jpg)

- Balcony seating (first come, first served): There are chairs in the balcony area so you and your friends can sit together as you arrive.
- The only thing not guaranteed is a reserved dining table: You may have access to a table or you may not — we don't promise a reserved dining table with this tier.
- Full access to everything else: Premium open bar (unlimited liquor until 12 AM), all 35 food items plus live food stations, live entertainment, DJ Sandy, and full dance floor access in the Big Ball Room.

Venue & seating arrangement

Here is how the Big Ball Room at Royal Albert's Palace is laid out: reserved round dining tables and VIP tables for 10 surround the central dance floor on the main level, while the elevated wrap-around balcony overlooks the entire dance floor and stage.

![Seating arrangement in the Big Ball Room: reserved dining & VIP tables around the dance floor, plus the upper balcony overlooking the entire ballroom](/venue/big-ball-room/big-ball-room-5.jpg)

2. Why is it $75 right now?

Venues, live food stations, open bar, and production are expensive — so these tickets will go up in price ($100 regular price, and higher at future events). We kept this introductory price as accessible as possible so as many people as possible can experience GoDesi's very first flagship New Year's Eve celebration.

3. What is the 1-year GoDesi Pass membership?

The GoDesi Pass is bigger than one night. It is our way of building a community of like-minded, motivated people who love great Desi parties and live events — and every single ticket buyer for NYE 2027 automatically receives a free 1-year GoDesi Pass (whether you buy the $75 balcony pass, seated dining tickets, or a VIP table).

- First preference & first invites: Because this is GoDesi's first flagship event, our founding pass holders are always first on the invite list whenever a new event drops.
- 1 year of free or discounted event entry: Enjoy free entry to events hosted or promoted by https://godesi.com — or discounted tickets where GoDesi and the organizer have an agreement.
- We negotiate & haggle for you: We work directly with event organizers to lock in discounted tickets for GoDesi Pass members.
- Unused singer & celebrity passes: Singers, performers, and celebrity guests often receive complimentary passes they don't use — we share those extra passes with our GoDesi Pass members first.

Which ticket should you pick?

- Pick the $75 GoDesi Pass (Balcony) if you want the club-style experience — open bar, 35 food items + live stations, dancing, mingling, and first-come balcony chairs at the lowest introductory price.
- Pick a Seated Ballroom Ticket or VIP Table for 10 if you are coming with family or a group that wants a guaranteed reserved dining table in the Big Ball Room — and remember, every ticket still includes the free 1-year GoDesi Pass.

Book your NYE 2027 tickets on GoDesi at https://godesi.com/events/new-year-eves-party-2027-edison or on https://www.newyearevesparty.com — or call/text Anil at 732-983-7958 or Rachna at 908-421-1685 with any questions.`,
  },
];

export function getStaticBlogPost(slug: string): StaticBlogPost | null {
  return STATIC_BLOG_POSTS.find((p) => p.slug === slug) ?? null;
}
