import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SidebarBanners } from "@/components/Banners";
import { ShareAnchor } from "@/components/ShareAnchor";
import { FaqAsk, FaqSearch } from "@/components/FaqSearch";
import { VideoEmbed } from "@/components/VideoEmbed";
import { SITE } from "@/lib/site";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";
import { MEDIA_UPGRADE_HREF, MEDIA_UPGRADE_PRICE_USD } from "@/lib/plans";
import { RSS_GUIDE_PATH } from "@/lib/rssGuide";
import {
  AUTO_RELEASE_DAYS,
  GIG_FEE_USD,
  GIG_MAX_USD,
  GIG_MIN_USD,
  MAX_GIGS_PER_SELLER,
} from "@/lib/gigs-shared";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "FAQ — everything you need to know",
  description:
    "What Godesi is, why to use it, and how listings, leads, tickets, property, weddings, temples, gigs, ads, points and claims work.",
};

function slugify(question: string) {
  return question
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

/** Every answer is useful only if the visitor can act on it straight away. */
const ACTIONS: { href: string; label: string }[] = [
  { href: "/signup", label: "📇 List your business free" },
  { href: "/venues", label: "🏛️ Find or list banquet halls & venues" },
  { href: "/farmaish", label: "🎶 Farmaish / Jhoomio (Live Song Requests)" },
  { href: "/farmaish/awards", label: "🏆 Best Singer Awards 2027" },
  { href: "/listings/new", label: "🛍 Post a listing (sell anything)" },
  { href: "/leads/new", label: "🎯 Post a requirement / hire someone" },
  { href: "/leads", label: "🔎 Browse buyer requirements" },
  { href: "/events/new", label: "🎉 Post an event & sell tickets" },
  { href: "/dashboard/gigs", label: "🛠️ Sell a gig ($5–$100)" },
  { href: "/real-estate", label: "🏠 Property, rentals & roommates" },
  { href: "/wedding", label: "💍 Find or offer wedding services" },
  { href: "/religious/new", label: "🛕 Add a temple or religious service" },
  { href: "/news/report", label: "📰 Share news as a member" },
  { href: "/journalists", label: "🎙 Become a local journalist" },
  { href: "/ambassador", label: "🎟️ Become an ambassador (free tickets)" },
  { href: "/desi-elite/apply", label: "🏆 Apply for GoDesi Elite" },
  { href: "/live/submit", label: "🎧 Add your radio or TV channel" },
  { href: "/live-radio", label: "🎧 Listen to desi radio" },
  { href: "/live-tv", label: "📺 Watch desi TV" },
  { href: "/dashboard/rewards", label: "🪙 Your points wallet" },
  { href: "/leaderboard", label: "🏅 Top contributors" },
  { href: "/advertise", label: "📢 Advertise on Godesi" },
  {
    href: "/website",
    label: `🌐 Custom websites from $${WEBSITE_OFFER.customPriceUsd}`,
  },
  { href: "/connect", label: "🤝 Connect & meet-ups" },
  { href: "/alumni", label: "🎓 Find your batchmates" },
  { href: "/resources", label: "🔗 Useful resources" },
  { href: "/faq#free-photos-videos", label: "🎬 Add photos & videos free" },
  { href: "/pricing", label: "💎 Membership plans" },
  { href: "/report", label: "🛡 Report an issue" },
];

/** Short how-to videos for claiming a listing (YouTube, Shorts or Vimeo links). */
const CLAIM_VIDEOS: { url: string; title: string }[] = [
  {
    url: "https://youtube.com/shorts/VX08V7z2-wY",
    title: "Your business may already be listed on Godesi: how to claim it",
  },
];

const FAQS: { q: string; a: React.ReactNode; id?: string }[] = [
  {
    q: "🌍 What is Godesi?",
    a: (
      <>
        <p>
          Godesi is a global desi platform that combines a business directory,
          professional network, lead marketplace, event platform and community
          hub — all in one place.
        </p>
        <p>You can:</p>
        <ul>
          <li>Discover businesses and professionals</li>
          <li>Post your requirements and get responses</li>
          <li>Promote and sell event tickets</li>
          <li>Sell small services as gigs, $5–$100, paid through Godesi</li>
          <li>List real estate, rentals and roommates</li>
          <li>Find wedding vendors and services</li>
          <li>Explore temples, religious services and community events</li>
          <li>Stay updated with curated desi news</li>
        </ul>
        <p>
          Think of Godesi as your digital identity + marketplace + community
          network, built for desis worldwide.
        </p>
        <div className="max-w-md pt-2">
          <VideoEmbed
            url="https://youtube.com/shorts/6TSmCHhahH8"
            title="Find South Asian Events & Businesses on GoDesi.com"
          />
        </div>
      </>
    ),
  },
  {
    q: "📸 How do I add lots of photos? (Google Photos album)",
    id: "google-photos-album",
    a: (
      <>
        <p>
          The easiest way — no uploading limits:
        </p>
        <ul>
          <li>
            1. Open <strong>photos.google.com</strong> on your phone or computer
            and sign in with any free Google account.
          </li>
          <li>
            2. Tap <strong>+ → Album</strong>, name it (e.g. &quot;My
            shop&quot;), and add your photos.
          </li>
          <li>
            3. Tap <strong>Share → Create link</strong> and copy the link — it
            looks like <em>photos.app.goo.gl/…</em>
          </li>
          <li>
            4. On your Godesi listing or business card, paste it into the{" "}
            <strong>Photo album link</strong> box and save.
          </li>
        </ul>
        <p>
          Your album then shows as a gallery on your Godesi page — Google hosts
          the photos free, so you can add as many as you like. Add or remove
          photos any time in Google Photos; your Godesi page stays in sync
          automatically.
        </p>
        <p>
          How many show on a business card or profile: <strong>Free</strong>{" "}
          shows 6 photos from your album and the 3 newest videos from your
          YouTube playlist. <strong>Pro</strong> shows 15 photos and the whole
          playlist. <strong>Featured</strong> (${MEDIA_UPGRADE_PRICE_USD} a
          year) shows every photo in your album and the whole playlist.{" "}
          <Link href={MEDIA_UPGRADE_HREF}>Upgrade to Featured →</Link>
        </p>
      </>
    ),
  },
  {
    q: "🎬 How do I add more pictures and videos for free?",
    id: "free-photos-videos",
    a: (
      <>
        <p>
          Link your free Google Photos album and YouTube playlist once, and
          everything you add there shows on your Godesi page by itself:
        </p>
        <ul>
          <li>
            1. Go to <Link href="/dashboard/profile">My card</Link> (sign in
            first).
          </li>
          <li>
            2. Paste your Google Photos album link in{" "}
            <strong>Photo album link</strong>.{" "}
            <Link href="#google-photos-album">How to make an album link →</Link>
          </li>
          <li>
            3. Paste your YouTube playlist or channel link in{" "}
            <strong>YouTube playlist or channel link</strong>, then save.
          </li>
        </ul>
        <p>
          New photos and uploads appear on your page automatically, with no
          upload limits on Godesi.
        </p>
        <VideoEmbed
          url="https://youtube.com/shorts/lXiPGJzgrO4"
          title="Build your business website in minutes on Godesi"
        />
      </>
    ),
  },
  {
    q: "📰 Can my website's blog posts show on my Godesi card? (RSS feed)",
    id: "rss-feed",
    a: (
      <>
        <p>
          Yes, on the Featured plan (${MEDIA_UPGRADE_PRICE_USD} a year). Paste
          your website&apos;s RSS feed address in your card and the 5 latest
          posts show on your Godesi page with links back to your site, updating
          by themselves.{" "}
          <Link href={RSS_GUIDE_PATH}>
            How RSS feeds work and how to find yours →
          </Link>
        </p>
        <p>
          No website or feed yet? Godesi can build you a custom website with an
          RSS feed for ${WEBSITE_OFFER.customPriceUsd} —{" "}
          <Link href="/website/custom">see custom websites</Link> or call Anil
          at{" "}
          <a href={WEBSITE_OFFER.ownerPhoneTel}>
            {WEBSITE_OFFER.ownerPhoneDisplay}
          </a>
          .
        </p>
      </>
    ),
  },
  {
    q: "🚀 Why should I list my business or profile on Godesi?",
    a: (
      <>
        <p>
          Because Godesi is built for visibility, trust and direct connections.
        </p>
        <p>When you list:</p>
        <ul>
          <li>
            You get a shareable profile page (like a digital business card)
          </li>
          <li>
            A QR code you can use on visiting cards, WhatsApp and social media
          </li>
          <li>A WhatsApp button so customers can contact you instantly</li>
          <li>Access to real buyers posting requirements (leads)</li>
          <li>The ability to promote events, services and listings</li>
        </ul>
        <p>
          👉 Most importantly: customers contact you directly — no middleman.{" "}
          <Link href="/signup">List free</Link>.
        </p>
      </>
    ),
  },
  {
    q: "💼 Can professionals (realtors, attorneys, astrologers, consultants) join?",
    a: (
      <>
        <p>Yes. Godesi supports both:</p>
        <ul>
          <li>Businesses (companies, shops, services)</li>
          <li>
            Professionals (individual experts like realtors, lawyers,
            astrologers, consultants)
          </li>
        </ul>
        <p>
          You get a personal profile plus a professional presence, which makes
          it perfect for independent service providers. See{" "}
          <Link href="/categories/professionals">
            Professionals &amp; Experts
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    q: "💸 Is it really free?",
    a: (
      <>
        <p>Yes. You can start completely free.</p>
        <p>The Free plan includes:</p>
        <ul>
          <li>Your profile page</li>
          <li>Up to 5 images</li>
          <li>QR code</li>
          <li>WhatsApp contact button</li>
          <li>Basic visibility in search</li>
        </ul>
        <p>Paid plans unlock:</p>
        <ul>
          <li>Up to 20 images</li>
          <li>Visible phone number and email</li>
          <li>Featured badge</li>
          <li>Higher ranking in search</li>
          <li>Access to leads (buyer requirements)</li>
        </ul>
        <p>
          👉 You can upgrade any time as your business grows — see{" "}
          <Link href="/pricing">pricing</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🎯 How do leads (buyer requirements) work?",
    a: (
      <>
        <p>Customers post what they need, for example:</p>
        <ul>
          <li>“Looking for a wedding photographer in New Jersey”</li>
          <li>“Need a 2BHK apartment under $2,000”</li>
        </ul>
        <p>Each requirement includes budget, location and a description.</p>
        <p>
          👉 Featured members can unlock and contact these leads directly, so
          customers are already looking for you instead of you chasing them.{" "}
          <Link href="/leads">Browse leads</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🎉 Can I post events and sell tickets?",
    a: (
      <>
        <p>Yes — Godesi includes a full event and ticketing system. You can:</p>
        <ul>
          <li>
            Create events (cultural, religious, business, weddings and more)
          </li>
          <li>Set ticket price and number of seats</li>
          <li>Accept online payments</li>
          <li>Generate QR-based tickets</li>
        </ul>
        <p>
          Customers get an email confirmation and a scannable QR ticket for
          entry — perfect for organisers, temples, communities and businesses.{" "}
          <Link href="/events/new">Post an event</Link>.
        </p>
        <VideoEmbed
          url="https://youtube.com/shorts/dO4XuvC2hN4"
          title="Promote your events, sell tickets and create coupons on Godesi"
        />
      </>
    ),
  },
  {
    q: "🌟 Why list my event on GoDesi?",
    id: "why-list-events",
    a: (
      <>
        <ul>
          <li>Free to post, seen by desi families searching for things to do near them.</li>
          <li>Sell tickets online with card payments, QR tickets by email and early-bird prices.</li>
          <li>Discount codes for your clients, sponsor packages and a short link for your flyer.</li>
          <li>Guest reviews and photo albums on your event page.</li>
          <li>Download your full sign-up list any time, and check guests in by QR code.</li>
          <li>Featured events take turns at the top of the GoDesi homepage.</li>
        </ul>
        <p><Link href="/events/new">Post your event</Link>.</p>
      </>
    ),
  },
  {
    q: "📋 Can I see who signed up for my event?",
    id: "event-signups",
    a: (
      <p>
        Yes. Open your event page while logged in as the organiser and download
        the attendee list — name, email, phone, tickets and check-in for every
        booking.
      </p>
    ),
  },
  {
    q: "🗑️ Can I delete my event?",
    id: "delete-event",
    a: (
      <p>
        Yes — the organiser (and GoDesi staff) see a <strong>Delete event</strong>{" "}
        button next to <strong>Edit event</strong>. If people have already paid
        for tickets, the event is hidden instead of deleted, so buyers keep their
        tickets and receipts. Past events stay up as a record of your work and
        drop off the upcoming lists on their own.
      </p>
    ),
  },
  {
    q: "🎁 How do I send someone free (comp) tickets for my event?",
    id: "comp-tickets",
    a: (
      <>
        <p>
          Use this when a guest paid you offline (cash, Zelle) or is your guest. It needs
          the Featured (Premium) plan.
        </p>
        <ol>
          <li>
            Log in with the account that posted the event and open{" "}
            <Link href="/dashboard/coupons">your coupons page</Link> →{" "}
            <strong>Send comp tickets</strong>.
          </li>
          <li>Pick the event and type the guest&apos;s name and email.</li>
          <li>
            Type how many of each ticket they get, e.g. 4 Couple + 3 Small Kid. One comp
            can cover up to 50 tickets.
          </li>
          <li>
            Pick <strong>100% off</strong> if they paid in full, or{" "}
            <strong>Fixed dollar amount</strong> to take off what they already paid; they
            pay the rest online.
          </li>
          <li>
            Click <strong>Send</strong>. The guest gets an email with a one-use code and a
            link that opens the event with those tickets and the code already filled in.
            You also see the code on screen so you can text it.
          </li>
        </ol>
        <p>
          The guest logs in (or signs up) with that email and books. Each ticket says{" "}
          <strong>Complimentary · paid in full</strong> and has its own QR code, emailed
          to them. On your coupons page the code changes to <strong>booked</strong> and
          lists the tickets; <strong>checked in</strong> shows once it is scanned at the
          door. Other tickets added to the same order are charged normally.
        </p>
      </>
    ),
  },
  {
    q: "🏷️ How do I make a coupon (discount code) for my event?",
    id: "event-coupon",
    a: (
      <>
        <ol>
          <li>
            Log in with the account that posted the event and open{" "}
            <Link href="/dashboard/coupons">your coupons page</Link>.
          </li>
          <li>
            Under <strong>Create a coupon</strong>, fill in:
            <ul>
              <li><strong>Event</strong> — pick your event.</li>
              <li>
                <strong>Code</strong> — the word your clients will type, e.g.{" "}
                <code>ANIL10</code> or <code>FRIENDS20</code> (letters, numbers
                and dashes).
              </li>
              <li>
                <strong>Discount type</strong> — percent off (e.g. 10%) or a
                fixed amount off (e.g. $20).
              </li>
              <li><strong>Amount</strong> — how much off.</li>
              <li>
                <strong>Total uses</strong> — leave blank for unlimited, or set
                a limit such as 50.
              </li>
              <li><strong>Expires on</strong> — optional.</li>
            </ul>
          </li>
          <li>
            Click <strong>Create coupon</strong>, then send the code to your
            clients.
          </li>
        </ol>
        <p>
          Buyers type the code in the <strong>Coupon code</strong> box when they
          buy tickets and the price drops before they pay. Each person can use
          a code once. Make as many codes as you like — one per group or
          promoter — and switch a code off on the same page.
        </p>
      </>
    ),
  },
  {
    q: "🎟️ How do buyers get their tickets?",
    id: "event-tickets-email",
    a: (
      <>
        <p>
          After paying, buyers get an email from GoDesi.com with their QR
          ticket, and the ticket is saved under{" "}
          <Link href="/dashboard/tickets">My tickets</Link>. One QR code admits
          everyone on that ticket — a couple ticket admits two.
        </p>
        <p>
          Show the QR at the entrance on a phone or printed. Organisers see
          every booking on the event&apos;s attendee list.
        </p>
      </>
    ),
  },
  {
    q: "⏳ Can I sell early-bird and late prices?",
    id: "event-price-windows",
    a: (
      <>
        <p>
          Yes. Each ticket type can have its own sale dates — for example
          early-bird prices until Dec 15 and regular prices from Dec 16. Ticket
          types outside their dates show as &ldquo;On sale from …&rdquo; or
          &ldquo;Sale ended&rdquo; and can&apos;t be bought. Ask us on{" "}
          <Link href="/contact">the contact page</Link> to set dates on your
          ticket types.
        </p>
      </>
    ),
  },
  {
    q: "🤝 Can businesses sponsor my event?",
    id: "event-sponsors",
    a: (
      <>
        <p>
          Yes. Events can list sponsor packages — a standee at the entrance, a
          banner in the hall, a logo on the LED screen, a sponsored table and
          more. Sponsors buy a package on the event page like a ticket, get
          their passes by email, and packages that include a GoDesi banner come
          with a code for a free 320×100 banner.
        </p>
      </>
    ),
  },
  {
    q: "🔗 Can my event have a short link?",
    id: "event-short-link",
    a: (
      <>
        <p>
          Every event has its own page at godesi.com/events/&hellip; you can
          share anywhere. For a big event we can add a short link such as{" "}
          {/* A plain link: redirects in next.config only run on full page loads. */}
          <a href="/nye2027">godesi.com/nye2027</a> that opens straight
          to the tickets — ask us on <Link href="/contact">the contact page</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🎟️ How do I get free event tickets as a GoDesi ambassador?",
    id: "ambassador-program",
    a: (
      <>
        <p>
          Join the free Community Ambassador &amp; Event Promotion Program:
          create an account, apply at{" "}
          <Link href="/ambassador">godesi.com/ambassador</Link> and sign the
          ethics pledge. Once approved, your{" "}
          <Link href="/ambassador/dashboard">ambassador dashboard</Link> gives
          you a tracked link for each event the GoDesi team assigns you.
        </p>
        <p>
          Confirmed tickets booked through your link within 30 days count
          for you. Reach the campaign target and you earn its benefit, such
          as complimentary tickets. Ambassadors are never paid cash,
          commission or points.
        </p>
        <p>
          More answers on the{" "}
          <Link href="/ambassador#faq">ambassador page</Link> and in the{" "}
          <Link href="/ambassador/terms">program terms</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🛠️ What are Gigs? Can I sell my skills on Godesi?",
    id: "gigs",
    a: (
      <>
        <p>
          Yes. A gig is a small, fixed-price service you sell through Godesi —
          a kundli reading, a logo, a tax-return check, an hour of tutoring,
          a resume rewrite. Every gig is priced between ${GIG_MIN_USD} and $
          {GIG_MAX_USD}, in whole dollars, so buyers know exactly what they pay
          and disputes stay small.
        </p>
        <ul>
          <li>
            Any member can list up to {MAX_GIGS_PER_SELLER} gigs from{" "}
            <Link href="/dashboard/gigs">your dashboard</Link> — free, no bank
            details needed to start.
          </li>
          <li>
            Offer up to three packages (Basic / Standard / Premium), each with
            its own price, delivery time, revisions and what is included.
          </li>
          <li>
            Add your own work photos, tags and an FAQ. Only buyers who paid and
            completed an order can leave a review, and you can reply.
          </li>
          <li>
            Gigs show on <Link href="/gigs">godesi.com/gigs</Link> and on your
            Godesi card.
          </li>
        </ul>
        <p>
          Buyers write a short brief and pay by card. The money is held by
          Godesi until the work is delivered — that guarantee is the reason to
          pay here instead of on WhatsApp.{" "}
          <Link href="/gigs/how-it-works">How gigs work</Link>.
        </p>
      </>
    ),
  },
  {
    q: "💵 How do gig sellers get paid, and what does Godesi keep?",
    id: "gig-payouts",
    a: (
      <>
        <p>
          The buyer pays the package price. Godesi keeps a flat ${GIG_FEE_USD}{" "}
          per order and the seller gets the rest — on a $50 gig the seller
          receives $48. The ${GIG_FEE_USD} is not profit: the card processor
          (Stripe) charges 2.9% + 30¢ on every payment, which on a $100 gig is
          the whole ${GIG_FEE_USD}. The fee also covers holding the money, the
          order room and dispute handling.
        </p>
        <p>When does the seller receive it?</p>
        <ul>
          <li>
            Money is released when the buyer clicks “release” on the delivered
            work, or automatically {AUTO_RELEASE_DAYS} days after delivery if
            the buyer does nothing.
          </li>
          <li>
            Connected a Stripe account under{" "}
            <Link href="/dashboard/payouts">Payouts</Link>? The released amount
            is transferred to it the same day and Stripe pays your bank on its
            normal schedule.
          </li>
          <li>
            Not connected yet? You can still list and sell. After your first
            paid order we prompt you to connect; until then released money is
            recorded as owed to you, and Godesi settles it by hand.
          </li>
          <li>
            If the buyer disputes, both sides say their piece in the order room
            and Godesi decides: pay the seller or refund the buyer.
          </li>
        </ul>
        <p>
          Full breakdown with worked examples:{" "}
          <Link href="/gigs/how-it-works">gigs/how-it-works</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🏠 Can I list property, rentals, or find roommates?",
    a: (
      <>
        <p>Yes. Godesi supports:</p>
        <ul>
          <li>Property sales (buy/sell)</li>
          <li>Rentals (apartments, homes, offices)</li>
          <li>Roommate matching (need a room / have a room)</li>
        </ul>
        <p>
          Listings include photos, location, budget or rent and preferences, and
          direct WhatsApp contact keeps it fast. See{" "}
          <Link href="/real-estate">real estate</Link> and{" "}
          <Link href="/rooms">rooms</Link>.
        </p>
      </>
    ),
  },
  {
    q: "💍 What about wedding services?",
    a: (
      <>
        <p>Godesi has a complete wedding marketplace. You can list or find:</p>
        <ul>
          <li>Photographers &amp; videographers</li>
          <li>Makeup artists</li>
          <li>Caterers</li>
          <li>DJs &amp; entertainment</li>
          <li>Wedding planners</li>
          <li>Venues</li>
          <li>Decorators</li>
        </ul>
        <p>
          👉 Users can also post wedding requirements and vendors respond.{" "}
          <Link href="/wedding">Wedding marketplace</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🛕 Does Godesi include temples and religious services?",
    a: (
      <>
        <p>Yes. Godesi features:</p>
        <ul>
          <li>Temples, gurudwaras, mosques and churches</li>
          <li>Religious events and festivals</li>
          <li>Community gatherings</li>
        </ul>
        <p>
          We combine basic public data, user submissions and event updates,
          which makes it a living spiritual and community directory.{" "}
          <Link href="/religious">Explore temples</Link>.
        </p>
      </>
    ),
  },
  {
    q: "📰 What is the news section?",
    a: (
      <>
        <p>
          Godesi shows curated desi news from trusted sources: headlines with
          images, short summaries and regular updates, so the platform stays
          active and engaging daily. <Link href="/news">Read the news</Link>.
        </p>
        <VideoEmbed
          url="https://youtube.com/shorts/YzYuR54r7JA"
          title="Godesi News: be a reporter and share your story"
        />
      </>
    ),
  },
  {
    id: "qr",
    q: "📲 How does the QR code help me?",
    a: (
      <>
        <p>
          Each user gets a unique QR code linked to their profile. Use it on
          visiting cards, flyers, WhatsApp and social media — anyone scanning it
          sees your full profile instantly.
        </p>
      </>
    ),
  },
  {
    q: "🔗 Can I share my profile easily?",
    a: (
      <>
        <p>Yes. Every profile can be:</p>
        <ul>
          <li>Shared on WhatsApp</li>
          <li>Copied as a link</li>
          <li>Used as a digital business card</li>
        </ul>
        <p>
          👉 For example: <code>godesi.com/yourname</code> — set your handle in{" "}
          <Link href="/dashboard/me">your profile</Link>.
        </p>
      </>
    ),
  },
  {
    q: "🏆 How do GoDesi Coins work?",
    a: (
      <>
        <p>
          Points are Godesi&apos;s recognition and rewards programme. They are not
          money and have no cash value — they simply reward the people who build
          the community.
        </p>
        <p>You earn points when:</p>
        <ul>
          <li>Someone joins using your referral link (+5)</li>
          <li>You post a listing or an event (+2)</li>
          <li>You review a business (+1)</li>
          <li>Your referral completes a profile, upgrades or posts</li>
          <li>You spend money with Godesi — 1 point for every $1</li>
        </ul>
        <p>You can spend points on:</p>
        <ul>
          <li>Featuring your listing</li>
          <li>Unlocking a buyer&apos;s contact details on a requirement</li>
          <li>Banner ads and promotion</li>
        </ul>
        <p>
          Your profile shows a <strong>Contribution Score</strong> bar with your
          Elite / Premium / Member badge, and the biggest contributors appear on
          the leaderboard.
        </p>
        <p>
          👉 <Link href="/dashboard/rewards">Your points wallet</Link> ·{" "}
          <Link href="/leaderboard">Top contributors</Link> ·{" "}
          <Link href="/rewards">Refer &amp; earn</Link>
        </p>
      </>
    ),
  },
  {
    q: "🎧 How do Live Radio and Live TV work?",
    a: (
      <>
        <p>
          Godesi plays desi radio stations and news channels through the
          broadcasters&apos; own official players, so the audio keeps going in the
          floating mini player while you browse. Nothing is hosted or
          re-streamed by Godesi.
        </p>
        <ul>
          <li>
            <Link href="/live-radio">🎧 Listen live</Link> — 20 built-in stations
            (Hindi, Punjabi, Tamil, Gurbani, UK and US desi radio) plus a free
            search across thousands more that play inside Godesi
          </li>
          <li>
            <Link href="/live-tv">📺 Watch live</Link> — desi news channels in
            Hindi, English, Marathi, Malayalam, Kannada and Tamil
          </li>
          <li>
            Every card has a <strong>🚩 Not working?</strong> button — tell us and
            we fix or remove it
          </li>
        </ul>
        <p>
          Own a station or channel?{" "}
          <Link href="/live/submit">Submit it here</Link> — $50/month carriage,{" "}
          <strong>free</strong> for charity, non-profit and community stations,
          and a premium package if you want to be featured at the top. Our team
          approves everything before it appears.
        </p>
      </>
    ),
  },
  {
    q: "🏆 What is GoDesi Elite?",
    a: (
      <>
        <p>
          GoDesi Elite is our recognition directory for outstanding desi
          business owners and professionals. You can apply yourself or nominate
          someone you admire, our team interviews you, and your profile is
          published with a video and your business awards.
        </p>
        <ul>
          <li>
            One-time interview fee including a 30–60 second video — $500 for a
            year, or $250 for five years while the launch offer runs
          </li>
          <li>$500 three-minute professional film from the content you supply</li>
          <li>$100 / $250 / $500 placement boosts — higher spend ranks higher</li>
          <li>Every nominee is invited to the annual GoDesi Elite Awards</li>
        </ul>
        <p>
          👉 <Link href="/desi-elite">Elite Directory</Link> ·{" "}
          <Link href="/desi-elite/apply">Apply or nominate</Link> ·{" "}
          <Link href="/desi-elite/awards">🏆 Awards ceremony</Link>
        </p>
      </>
    ),
  },
  {
    q: "💬 Can I chat with other desis?",
    a: (
      <>
        <p>
          Use <Link href="/connect">Connect</Link> to find people near you for
          networking, mentorship and meet-ups, or WhatsApp a member straight from
          their profile — every card has a chat button.
        </p>
        <p>
          Our community group on{" "}
          <Link href="/contact">Telegram</Link> is where the chit-chat happens;
          the old site-wide chat room has been retired.
        </p>
      </>
    ),
  },
  {
    q: "🌍 Which countries does Godesi support?",
    a: (
      <>
        <p>Godesi is global.</p>
        <ul>
          <li>Works in the USA, India, UK and beyond</li>
          <li>Supports multiple currencies</li>
          <li>Shows relevant pricing based on visitor location</li>
        </ul>
        <p>👉 Built for the global desi community.</p>
      </>
    ),
  },
  {
    q: "🔒 Where does your data come from?",
    a: (
      <>
        <p>Godesi uses:</p>
        <ul>
          <li>User-submitted listings</li>
          <li>Claimable starter listings</li>
          <li>Public/open data (limited and compliant)</li>
        </ul>
        <p>👉 We do NOT copy or scrape other platforms.</p>
      </>
    ),
  },
  {
    id: "i-found-my-business-already-listed-what-do-i-do",
    q: "🛠 I found my business already listed. How do I claim it?",
    a: (
      <>
        <p>
          Some businesses are added as free starter listings. If yours is one of
          them, claim it and it becomes yours to edit:
        </p>
        <ol>
          <li>
            <Link href="/signup">Sign up</Link> or <Link href="/login">log in</Link>{" "}
            to Godesi. A free account is enough.
          </li>
          <li>
            Open your listing. Search for your business name, or use the claim
            link you were sent.
          </li>
          <li>
            Click <strong>“Is this your business? Claim it”</strong>. If you are
            not logged in, the button says “Sign in to claim this business”.
          </li>
          <li>
            Tell us how you are connected to the business (at least 20
            characters), e.g. “I am the owner of this business, our office is in…”. Add a contact number so we can verify you.
          </li>
          <li>
            Click <strong>Claim &amp; Continue to Package Checkout</strong> right
            on your listing page to claim ownership with the GoDesi Marketing
            Package (see what&apos;s included on{" "}
            <Link href="/advertise/proposal">our partnership overview</Link>, but
            always start checkout from your listing&apos;s Claim button so it
            attaches to your page). Once paid, ownership transfers automatically
            — your listing becomes Verified &amp; Featured, direct
            phone/WhatsApp/website links unlock, and all future customer
            inquiries go directly to you at <strong>$0 per lead</strong>.
          </li>
        </ol>
        <p>
          Once claimed, the “Unclaimed” tag disappears and you can edit
          everything from <Link href="/dashboard/profile">your dashboard</Link>{" "}
          (or <Link href="/venues/dashboard">your venue dashboard</Link> for
          venues): logo, photos, video, halls, packages, WhatsApp, website and
          contact details.
        </p>
        <p>
          Listed under the wrong category, like a bakery shown under Food? Claim it
          anyway, then change the category on the same dashboard page.
        </p>
        {CLAIM_VIDEOS.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {CLAIM_VIDEOS.map((video) => (
              <VideoEmbed key={video.url} url={video.url} title={video.title} />
            ))}
          </div>
        ) : null}
      </>
    ),
  },
  {
    id: "unclaimed-leads-and-paid-claim",
    q: "💰 How do unclaimed listings, pay-per-lead unlocks ($50 / $35), and Paid Claim Packages work?",
    a: (
      <>
        <p>
          Every business and venue added to GoDesi stays <strong>active</strong>{" "}
          so customers across the USA can discover it. On{" "}
          <strong>unclaimed</strong> listings, direct phone numbers, WhatsApp
          links, and external websites are hidden — customer inquiries come to
          GoDesi first.
        </p>
        <p>
          When a real customer inquires about an unclaimed business or venue,
          the owner has <strong>two simple choices</strong>:
        </p>
        <ol>
          <li>
            <strong>Option 1 — Pay-per-Lead Unlock:</strong> Pay a one-time fee
            via Stripe (default <strong>$50</strong> for banquet/event venue
            leads and <strong>$35</strong> for local business leads) on the
            private unlock link we send you to immediately reveal the
            customer&apos;s full name, phone number, email, and event/inquiry
            details.
          </li>
          <li>
            <strong>Option 2 — Claim + GoDesi Marketing Package (Best Value):</strong>{" "}
            Open your listing page (or click the Claim button on your lead
            unlock page) and complete paid Claim checkout for the GoDesi
            Marketing Package (Featured profile, 12-month banner placement, and
            an AI-powered SEO website — package details at{" "}
            <Link href="/advertise/proposal">/advertise/proposal</Link>). Starting
            checkout from your listing attaches ownership automatically, unlocks
            your direct phone, WhatsApp, and website, and delivers{" "}
            <strong>all future customer leads directly at $0 per lead</strong>.
          </li>
        </ol>
      </>
    ),
  },
  {
    id: "godesi-venues-marketplace",
    q: "🏛️ How does the GoDesi National Venue Marketplace work? (Is GoDesi a booking agent?)",
    a: (
      <>
        <p>
          <Link href="/venues">GoDesi Venues</Link> is a nationwide USA
          directory of banquet halls, wedding venues, party halls, hotel
          ballrooms, and multi-hall spaces searchable by state, city, ZIP code,
          category, event type, and guest capacity.
        </p>
        <p>
          <strong>Important:</strong> GoDesi is a{" "}
          <strong>marketing and lead-generation platform — NOT a booking agent</strong>.
          GoDesi does not negotiate prices, collect booking deposits, guarantee
          availability, or charge a commission percentage on your final booking.
          Venues handle all quotes, tours, contracts, deposits, and bookings
          directly with customers.
        </p>
        <p>
          Own or manage a venue? List your property and all its halls under one
          parent listing at <Link href="/venues/join">/venues/join</Link> and
          manage photos, floor plans, brochures, and inquiries in{" "}
          <Link href="/venues/dashboard">/venues/dashboard</Link>.
        </p>
        <div className="max-w-md pt-2">
          <VideoEmbed
            url="https://youtube.com/shorts/vllyvILeAKs"
            title="Find Your Perfect Event Venue with GoDesi.com"
          />
        </div>
      </>
    ),
  },
  {
    id: "nye-seat-assignment",
    q: "🪑 How are seats and tables assigned at the Grand New Year's Eve Party?",
    a: (
      <>
        <p>
          Tables <strong>closest to the dance floor</strong> are reserved for{" "}
          <strong>VIP tables</strong>.
        </p>
        <p>
          As you move further away from the dance floor, seating is assigned
          based on <strong>two factors</strong>:
        </p>
        <ul>
          <li>
            <strong>Ticket price paid:</strong> Guests who paid a higher ticket
            price are placed closer to the dance floor.
          </li>
          <li>
            <strong>Group / party size:</strong> We seat groups together based
            on how large the party is.
          </li>
        </ul>
        <p>
          <strong>Example:</strong> A group of 8 who paid{" "}
          <strong>$80 each</strong> will be seated further back compared to a
          group of 8 who paid <strong>$100 each</strong>.
        </p>
        <p>
          For seating questions or group requests, please reach out to{" "}
          <strong>Rachna (908-421-1685)</strong> or{" "}
          <strong>Anil (732-983-7958)</strong>.
        </p>
      </>
    ),
  },
  {
    id: "godesi-farmaish-best-singer-awards",
    q: "🎶 What is GoDesi Farmaish (Jhoomio.com) and Best Singer Awards 2027?",
    a: (
      <>
        <p>
          <Link href="/farmaish">GoDesi Farmaish</Link> (also accessible at{" "}
          <strong>Jhoomio.com</strong>) lets any singer, DJ, live band, or
          singing club create a free live QR song-request board at{" "}
          <Link href="/farmaish/new">/farmaish/new</Link>.
        </p>
        <ul>
          <li>
            <strong>No login for guests:</strong> Audience members scan the QR
            code on tables or stage screens to request songs, upvote songs
            already in the queue, and boost priority with optional Stripe tips.
          </li>
          <li>
            <strong>Stage controls &amp; venue linking:</strong> Performers
            control the queue (Now Singing / Done / Skip) from their phone and
            link their live board to any GoDesi Venue or Club.
          </li>
          <li>
            <strong>Best Singer Awards 2027:</strong> Guest 1–5 star ratings and
            crowd votes feed directly into the{" "}
            <Link href="/farmaish/awards">Best Singer Awards 2027 Leaderboard</Link>{" "}
            (also at <strong>BestSingerAwards.com</strong>).
          </li>
        </ul>
      </>
    ),
  },
  {
    q: "⚠️ I signed up, but I don't see the claim button any more. What now?",
    a: (
      <>
        <p>
          After you sign up and verify your email, Godesi takes you to your
          dashboard. Just open your listing (or the claim link) again. Now that
          you are logged in, you will see{" "}
          <strong>“Is this your business? Claim it”</strong>.
        </p>
        <p>
          Do not create a new business card first. Each account can own only one
          business, so a new card blocks you from claiming your existing
          listing. Created one by mistake? Email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> and we
          will sort it out.
        </p>
      </>
    ),
  },
  {
    q: "🙋 Can Godesi hand my listing to me without the claim form?",
    a: (
      <>
        <p>
          Yes. Email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> with
          your listing link and the email address you want to use. Our team can
          hand the listing to that email. If you are new to Godesi, you will get
          an email with a link to set your password.
        </p>
      </>
    ),
  },
  {
    q: "🔍 My business is not on Godesi. Can I still claim it?",
    a: (
      <>
        <p>
          There is nothing to claim, so just{" "}
          <Link href="/signup">list your business free</Link>. It takes a few
          minutes and the listing is yours straight away.
        </p>
      </>
    ),
  },
  {
    q: "🚫 Someone else claimed my business. What can I do?",
    a: (
      <>
        <p>
          If the page says “This listing has already been claimed” and it was not
          you, <Link href="/report">report it</Link> or email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> with proof
          that you run the business. We review every case.
        </p>
      </>
    ),
  },
  {
    q: "❌ How do I remove my listing or data?",
    a: (
      <>
        <p>
          Before you remove your business, consider keeping it live — listing on{" "}
          <strong>GoDesi.com is completely free</strong>. Your page brings free
          local discovery, Google visibility, page views, and direct customer
          inquiries year-round at zero cost (check the view count on your
          business page to see the traffic you would be giving up).
        </p>
        <p>
          If you still want your listing permanently removed, email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>. We
          verify your request and remove your data — see our{" "}
          <Link href="/privacy">privacy policy</Link>. Please note two permanent
          consequences of hard-deleting a business:
        </p>
        <ul>
          <li>
            <strong>Old URL &amp; QR code released:</strong> hard-deleting a
            business frees up its old GoDesi URL and QR code slug, so another
            business could theoretically claim that address later.
          </li>
          <li>
            <strong>Cannot be re-added for life:</strong> once a business is
            permanently removed from GoDesi.com, it cannot be added back for
            life.
          </li>
        </ul>
      </>
    ),
  },
  {
    q: "🤝 Why is Godesi worth using?",
    a: (
      <>
        <p>Because it combines everything in one place:</p>
        <ul>
          <li>Visibility (directory)</li>
          <li>Leads (requirements)</li>
          <li>Trust (profiles + reviews)</li>
          <li>Growth (ads + referrals)</li>
          <li>Community (events + temples + news)</li>
        </ul>
        <p>👉 Instead of using five different platforms, you use one.</p>
      </>
    ),
  },
  {
    q: "🗂 What can I list in each category?",
    a: (
      <>
        <p>
          Godesi has 15 categories and 130+ subcategories. Pick the closest one
          — it decides which searches, filters and “Recommended links” boxes you
          appear in.
        </p>
        <ul>
          <li>
            <strong>🏠 Home Services</strong> — plumbers, electricians,
            carpenters, AC repair, painters, pest control, packers &amp; movers,
            interior designers, appliance repair, plus everyday helpers: home
            cleaning, housekeeping &amp; maid service, car wash &amp; detailing,
            babysitting &amp; nanny, elder care, snow removal &amp; yard work
            and handyman/odd jobs. If you personally offer “I&apos;ll clean your
            house” or “I&apos;ll wash your car”, this is your category.
          </li>
          <li>
            <strong>🎓 Education &amp; Training</strong> — home tutors, coaching
            centres, playschools and daycare, music, dance and language classes,
            computer training, study-abroad consultants and sports coaching.
          </li>
          <li>
            <strong>💼 Business &amp; IT Services</strong> — chartered
            accountants, tax and GST consultants, lawyers, printing and signage,
            web and app development, digital marketing, courier and logistics,
            staffing and insurance.
          </li>
          <li>
            <strong>🍛 Food &amp; Catering</strong> — restaurants, sweet shops,
            caterers, tiffin services, cloud kitchens, street food, cooks &amp;
            chefs and cooking at home for people who cook to order from their
            own kitchen.
          </li>
          <li>
            <strong>🛒 Grocery &amp; Daily Needs</strong> — desi grocery stores,
            spice shops, bakeries, dairy, meat and organic suppliers.
          </li>
          <li>
            <strong>💇 Beauty &amp; Wellness</strong> — salons, spas, mehndi
            artists, bridal makeup, ayurveda, yoga and fitness trainers.
          </li>
          <li>
            <strong>🏥 Health &amp; Medical</strong> — doctors, dentists,
            physiotherapy, diagnostics, pharmacies and mental-health support.
          </li>
          <li>
            <strong>💍 Weddings &amp; Events</strong> — photographers,
            videographers, makeup artists, decorators, DJs, planners, venues and
            priests.
          </li>
          <li>
            <strong>🏢 Real Estate &amp; Homes</strong> — real estate agents
            (see the agent profile below), flats for sale and rent, plots,
            commercial property, builders, home loans and property management.
          </li>
          <li>
            <strong>🛏 Rooms &amp; Roommates</strong> — need a room, have a room,
            shared apartments, PG and student housing.
          </li>
          <li>
            <strong>✈️ Travel &amp; Transport</strong> — travel agents, carpool
            &amp; rideshare, taxis, tempo travellers and buses, hotels,
            homestays, visa help, pilgrimage tours and car rentals.
          </li>
          <li>
            <strong>🪔 Religious &amp; Cultural</strong> — temples, gurudwaras,
            mosques and churches, pandits, astrologers, pooja samagri and katha.
          </li>
          <li>
            <strong>🎓 Professionals &amp; Experts</strong> — real estate
            agents, attorneys, accountants, astrologers, consultants, insurance
            agents, financial advisors, immigration consultants and
            doctors/therapists. Choose this if you are an individual expert
            rather than a shop.
          </li>
          <li>
            <strong>🛍 Buy &amp; Sell Marketplace</strong> — second-hand
            electronics, furniture, vehicles, appliances and books.
          </li>
          <li>
            <strong>👷 Jobs &amp; Staffing</strong> — drivers, cooks, maids,
            security guards, sales roles and placement consultants.
          </li>
        </ul>
        <p>
          Not sure? Use <Link href="/post">+ Post</Link> — pick what you are
          posting, then the category, and the right form opens with everything
          pre-filled.
        </p>
      </>
    ),
  },
  {
    q: "🏡 I am a real estate agent — what do I get?",
    a: (
      <>
        <p>
          Agents get a full profile page, not just a card. From{" "}
          <Link href="/dashboard/agent">your agent credentials page</Link> you
          add:
        </p>
        <ul>
          <li>
            Headline stats: total sales volume, years of experience,
            transactions and average price
          </li>
          <li>
            Service areas — every town you cover, so local searches find you
          </li>
          <li>Licence number, licensing state and your brokerage</li>
          <li>Designations, certifications and awards by year</li>
          <li>
            Specialties: buyers, sellers, rentals, residential, commercial,
            investment
          </li>
          <li>
            A recent-sales table with date, address, price and the side you
            represented
          </li>
          <li>Your live property listings, shown as “Available listings”</li>
        </ul>
        <p>
          Clients reviewing you also rate local knowledge, process expertise,
          responsiveness and negotiation, which appear as averages on your
          profile.
        </p>
      </>
    ),
  },
  {
    q: "🎟 How do discount coupons work?",
    a: (
      <>
        <p>Coupons work in two directions:</p>
        <ul>
          <li>
            <strong>Godesi coupons</strong> — we issue codes you can pass to
            clients for membership upgrades, advertising or event tickets. Each
            code has a percent or fixed discount, an expiry date and a usage
            limit.
          </li>
          <li>
            <strong>Your own coupons</strong> — event organisers create codes
            for their own tickets from{" "}
            <Link href="/dashboard/coupons">your coupons page</Link> and share
            them with customers, e.g. an early-bird or community discount.
          </li>
        </ul>
        <p>
          Buyers enter the code at checkout; we validate the scope, expiry and
          remaining uses before the discount applies.
        </p>
      </>
    ),
  },
  {
    q: "🔗 What are Resources / important links?",
    a: (
      <>
        <p>
          <Link href="/resources">Resources</Link> is a curated set of useful
          links — visas, taxes, remittances, travel and community services —
          filtered by category.
        </p>
        <p>
          You can buy a spot in the “Recommended links” box shown on category
          pages, business cards and property listings from{" "}
          <Link href="/resources/new">Advertise a link</Link>: $10 per 1,000
          views, packs of 1,000 / 5,000 / 10,000. No artwork needed, sponsored
          links are labelled, and your link retires itself the moment the views
          you paid for are delivered.
        </p>
      </>
    ),
  },
  {
    q: "🤝 What is Connect?",
    a: (
      <>
        <p>
          <Link href="/connect">Connect</Link> is for meeting other desis for
          professional and community reasons — networking, industry discussions,
          mentorship, cultural meetups, workshops, local community groups,
          fitness, hobbies and family-friendly activities.
        </p>
        <p>
          Dating is <strong>opt-in</strong>: members who are single and 21+ can
          tick &ldquo;Open to dating&rdquo;, and only other members who ticked
          it see that. Profiles are moderated, adult content is removed and the
          account blocked, and you can report or block anyone.
        </p>
      </>
    ),
  },
  {
    q: "🚗 Can I offer or find a carpool?",
    a: (
      <>
        <p>
          Yes — post under Travel &amp; Transport → Carpool &amp; Rideshare with
          your route, city and timings. Riders contact you on WhatsApp directly;
          Godesi does not take a cut or handle the money. Please share costs
          only and follow your local rules on paid rides.
        </p>
      </>
    ),
  },
  {
    q: "🛡️ How do I hire safely, and what if something goes wrong?",
    a: (
      <>
        <p>
          Before hiring anyone: check their profile, images and reviews; speak
          directly on WhatsApp or phone; ask for samples or references; get the
          price, deliverables and timeline confirmed in writing; use a clear
          agreement rather than a verbal promise; avoid paying the full amount in
          advance and keep proof of every payment; read other members&apos; reviews;
          and if something feels off, take your time before committing.
        </p>
        <p>
          Buying or selling an item? Verify the seller, pay on collection, meet in a
          busy public place, test the item, check documents for vehicles and
          property, and treat prices far below market or pressure to decide
          instantly as red flags.
        </p>
        <p>
          Godesi is a listing platform and is not a party to any transaction — we
          never hold money. We do review complaints and may warn, suspend or remove
          accounts. Full guide:{" "}
          <Link href="/safety">Trust &amp; safety</Link>. Something wrong?{" "}
          <Link href="/report">Report an issue</Link>.
        </p>
      </>
    ),
  },
];

/** Shown under their own heading: booking banners and checking their numbers. */
const AD_FAQS: { q: string; a: React.ReactNode; id?: string }[] = [
  {
    q: "📢 How does advertising work?",
    a: (
      <>
        <p>You can promote your business using:</p>
        <ul>
          <li>Sidebar banners (300×250)</li>
          <li>Header banners</li>
          <li>Featured listings</li>
        </ul>
        <p>
          Your dashboard shows impressions, clicks and performance — simple,
          measurable advertising built into the platform.{" "}
          <Link href="/advertise">Advertise on Godesi</Link>.
        </p>
      </>
    ),
  },
  {
    q: "📊 How do I see the views and clicks of the banner I booked?",
    id: "banner-stats",
    a: (
      <>
        <ol>
          <li>
            Book your banner on <Link href="/advertise">Advertise</Link> while
            logged in — or, if GoDesi set it up for you, make sure your account
            uses the email you gave us.
          </li>
          <li>
            Log in and open{" "}
            <Link href="/dashboard/ads">Dashboard → My ads</Link> any time.
          </li>
          <li>
            Each of your banners shows its <strong>views</strong> (how often it
            was shown), <strong>clicks</strong> (visitors sent to your website)
            and <strong>click rate</strong>, plus your totals. The numbers
            update live, with every view and click.
          </li>
        </ol>
        <p>
          Before you book, each spot&apos;s page shows what it delivers — e.g.
          the{" "}
          <Link href="/advertise/where/header#stats">
            header banner&apos;s views and clicks
          </Link>
          . Only you (and GoDesi admins) can see your own banner&apos;s numbers.
        </p>
      </>
    ),
  },
  {
    q: "🗓 How do I book a banner?",
    id: "book-banner",
    a: (
      <>
        <ol>
          <li>
            Log in, open <Link href="/advertise">Advertise</Link> and pick a
            spot — <Link href="/advertise/where/header">header</Link>, sidebar,
            homepage hero and more.
          </li>
          <li>
            Choose how many months, enter a coupon code if you have one, and
            pay online.
          </li>
          <li>
            Upload your banner in{" "}
            <Link href="/dashboard/ads">Dashboard → My ads</Link> (no design?{" "}
            <Link href="/advertise/design">get sizes and design help</Link>).
            We approve it within a day and it goes live.
          </li>
        </ol>
      </>
    ),
  },
  {
    q: "🔎 Can I see a banner spot's numbers before I buy?",
    id: "spot-stats",
    a: (
      <>
        <p>
          Yes. Every spot has its own page with live totals — views, clicks,
          click rate and views a day — for all the banners that have run
          there. For example, the{" "}
          <Link href="/advertise/where/header#stats">header banner spot</Link>
          . Open any spot from <Link href="/advertise">Advertise</Link> and
          scroll to &ldquo;This spot&apos;s numbers&rdquo;.
        </p>
      </>
    ),
  },
  {
    q: "🧮 How are banner views and clicks counted?",
    id: "banner-counting",
    a: (
      <>
        <p>
          A <strong>view</strong> is counted each time a page shows your
          banner; a <strong>click</strong> each time someone taps it and is
          sent to your website. Click rate is clicks ÷ views. Your numbers
          are private: only you and GoDesi admins see them in{" "}
          <Link href="/dashboard/ads">My ads</Link>; spot pages show totals for
          the spot, never one advertiser&apos;s numbers.
        </p>
      </>
    ),
  },
];

export default function FaqPage() {
  const faqItems = [...FAQS, ...AD_FAQS].map((faq) => ({
    q: faq.q,
    anchor: faq.id ?? slugify(faq.q),
  }));
  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1">
        <LegalPage title="Godesi FAQ — everything you need to know">
          <FaqSearch items={faqItems} />

          <h2>⚡ Do it now — direct links</h2>
          <div className="not-prose grid gap-2 sm:grid-cols-2">
            {ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50"
              >
                {action.label}
              </Link>
            ))}
          </div>


          {FAQS.map((faq, index) => (
            <FaqItem key={faq.q} faq={faq} open={index === 0} />
          ))}

          <h2 id="advertising" className="scroll-mt-24">
            📢 Advertising &amp; banners
          </h2>
          {AD_FAQS.map((faq) => (
            <FaqItem key={faq.q} faq={faq} open={false} />
          ))}

          <h2>❓ Can&apos;t find your answer? Ask us</h2>
          <p>
            Drop your question below — we&apos;ll email you a personal answer.
            Or write to{" "}
            <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.
          </p>
          <FaqAsk />

          <h2>🚀 Final thought</h2>
          <p>
            Godesi is not just a listing site. It is your digital identity,
            growth engine and community network. 👉{" "}
            <Link href="/signup">Start free</Link> and grow as you need.
          </p>
        </LegalPage>
      </div>

      <SidebarBanners />
    </div>
  );
}

function FaqItem({
  faq,
  open,
}: {
  faq: { q: string; a: React.ReactNode; id?: string };
  open: boolean;
}) {
  const anchor = faq.id ?? slugify(faq.q);
  return (
    <details
      id={anchor}
      open={open}
      className="group scroll-mt-24 rounded-xl border border-slate-200 open:bg-slate-50/60"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-base font-bold text-slate-900">
        {faq.q}
        <span className="text-slate-400 transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3 px-4 pb-4">
        {faq.a}
        <ShareAnchor anchor={anchor} title={faq.q} />
      </div>
    </details>
  );
}
