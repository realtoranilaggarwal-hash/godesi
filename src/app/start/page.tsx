import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PostAnything } from "@/components/PostAnything";
import { ProfileQuiz } from "@/components/ProfileQuiz";
import { Alert, Card } from "@/components/ui";
import { CompletionBar } from "@/components/CompletionBar";
import { GuideSteps, type GuideStep } from "@/components/GuideSteps";
import { founderBrick } from "@/lib/memberBricks";
import { COMPLETE_PROFILE } from "@/lib/professionalsQueries";
import { cardItems, personalItems, profileCompletion } from "@/lib/profileCompletion";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Welcome — what brings you here?",
  robots: { index: false },
};

type Path = "business" | "professional" | "explore";

const PATHS: { id: Path; icon: string; label: string; blurb: string }[] = [
  { id: "business", icon: "🏪", label: "I own a business", blurb: "Get customers from your free card" },
  { id: "professional", icon: "💼", label: "I'm a professional", blurb: "Show your skills, get hired" },
  { id: "explore", icon: "🧭", label: "Just exploring", blurb: "Events, news, tools & more" },
];

const isPath = (value?: string): value is Path =>
  value === "business" || value === "professional" || value === "explore";

/**
 * Where brand-new members land after verifying their email: "What brings you
 * here?", then a numbered checklist for that path, with the profile-completion
 * bar on top. The site stays ad-free for them until the profile is finished.
 */
export default async function StartPage({
  searchParams,
}: {
  searchParams: { path?: string; verified?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/signup?next=/start");

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    select: {
      id: true,
      slug: true,
      status: true,
      hideContact: true,
      categorySlug: true,
      subcategorySlug: true,
      city: true,
      description: true,
      whatsappNumber: true,
      phone: true,
      availability: true,
      logoUrl: true,
      albumUrl: true,
      _count: { select: { media: { where: { type: "IMAGE" } }, deals: true } },
    },
  });

  const [row, brick, listed, gigs] = await Promise.all([
    profileCompletion(user.id),
    founderBrick(user.id),
    db.user.count({ where: { ...COMPLETE_PROFILE, id: user.id } }),
    db.gig.count({ where: { sellerId: user.id } }),
  ]);

  const path: Path = isPath(searchParams.path)
    ? searchParams.path
    : business || user.joinGoals.includes("business-profile")
      ? "business"
      : user.role === "CLIENT"
        ? "explore"
        : "professional";

  const card = business ? { ...business, mediaCount: business._count.media } : null;
  const cardChecks = new Map(cardItems(card).map((item) => [item.key, item.done]));
  const personal = new Map(personalItems(user).map((item) => [item.key, item.done]));

  const privacy: GuideStep = {
    key: "privacy",
    title: "🔒 Your privacy",
    body:
      (user.personalProfileHidden
        ? "Your personal profile is switched off — only your business card is public. "
        : "Your personal profile (godesi.com/you) is public. Switch it off any time on My profile and only your business card shows. ") +
      (business
        ? business.hideContact
          ? "Your card hides your phone and email; customers reach you on WhatsApp."
          : "Your card shows your phone and email — untick “Show my phone and email” on the card form to hide them."
        : "On a business card you can also hide your phone and email."),
    href: "/dashboard/me",
    cta: "My profile settings",
    links: business ? [{ href: "/dashboard/profile", label: "Card contact settings" }] : [],
  };

  const steps: Record<Path, GuideStep[]> = {
    business: [
      {
        key: "card",
        title: business ? "Your free business card is created" : "Create or claim your business card",
        body: business
          ? "Customers find it in the directory and search."
          : "Add your business in 2 minutes — or claim it if it is already listed.",
        href: business ? `/business/${business.slug}` : "/dashboard/profile",
        cta: business ? "View my card" : "Create my card",
        done: Boolean(business),
        links: business ? [] : [{ href: "/claim-business", label: "Claim an existing listing" }],
      },
      {
        key: "details",
        title: "Add photos, hours and WhatsApp",
        body: "Cards with a logo or photos and a WhatsApp number get far more enquiries.",
        href: "/dashboard/profile",
        cta: "Edit my card",
        done:
          Boolean(business) &&
          Boolean(cardChecks.get("photos")) &&
          Boolean(cardChecks.get("contact")) &&
          (cardChecks.get("hours") ?? true),
        links: [{ href: "/dashboard/media", label: "Upload photos" }],
      },
      {
        key: "deal",
        title: "Post a deal",
        body: "A discount or coupon puts your card on the deals page.",
        href: "/dashboard/deals",
        cta: "Post a deal",
        done: (business?._count.deals ?? 0) > 0,
      },
      {
        key: "qr",
        title: "Share your QR code",
        body: "Print the QR for your counter or send your card link on WhatsApp.",
        href: "/dashboard/card",
        cta: "Get my QR",
        done: business ? undefined : false,
      },
      privacy,
    ],
    professional: [
      {
        key: "personal",
        title: "Complete your personal profile",
        body: "Pick your handle, add a photo and your city.",
        href: "/dashboard/me",
        cta: "Edit my profile",
        done: Boolean(personal.get("username") && personal.get("avatar") && personal.get("location")),
      },
      {
        key: "headline",
        title: "Add a headline and skills",
        body: "One line on what you do, plus the skills clients search for.",
        href: "/dashboard/me",
        cta: "Add headline & skills",
        done: Boolean(user.headline?.trim()) && user.skills.length > 0,
      },
      {
        key: "listed",
        title: "Appear in Professionals",
        body: user.personalProfileHidden
          ? "Your personal profile is switched off — switch it on to be listed."
          : "Verified email, handle, headline and a bio or skills put you in the free directory.",
        href: "/professionals",
        cta: listed ? "See the directory" : "See who's listed",
        done: listed > 0,
      },
      {
        key: "gig",
        title: "Post a gig",
        body: "Sell a service at a fixed price — clients order and pay online.",
        href: "/dashboard/gigs",
        cta: "Post a gig",
        done: gigs > 0,
      },
      privacy,
    ],
    explore: [
      {
        key: "categories",
        title: "Browse categories",
        body: "Desi businesses and services near you, by category.",
        href: "/categories",
        cta: "Browse categories",
      },
      {
        key: "events",
        title: "Find events",
        body: "Melas, garbas, concerts and meetups.",
        href: "/events",
        cta: "See events",
      },
      {
        key: "news",
        title: "Read desi news",
        body: "Headlines from the community.",
        href: "/news",
        cta: "Read news",
      },
      {
        key: "tools",
        title: "Try the free tools",
        body: "Marketing, design, video and SEO tools.",
        href: "/tools",
        cta: "Open tools",
      },
      privacy,
    ],
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {searchParams.verified ? (
        <Alert tone="success">Email verified — welcome to GoDesi!</Alert>
      ) : null}
      <div>
        <h1 className="text-2xl font-bold">Welcome, {user.name.split(" ")[0]} 👋</h1>
        <p className="text-sm text-slate-600">
          A few quick steps to get set up. You can come back any time at{" "}
          <strong>godesi.com/start</strong>.
        </p>
      </div>

      {row ? <CompletionBar completion={row.completion} /> : null}

      <Card>
        <h2 className="text-lg font-bold">What brings you here?</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {PATHS.map((option) => {
            const active = option.id === path;
            return (
              <Link
                key={option.id}
                href={`/start?path=${option.id}`}
                aria-current={active ? "page" : undefined}
                scroll={false}
                className={`rounded-xl border-2 p-3 transition ${
                  active
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50"
                }`}
              >
                <p className="text-sm font-bold text-slate-800">
                  {option.icon} {option.label}
                </p>
                <p className="text-xs text-slate-500">{option.blurb}</p>
              </Link>
            );
          })}
        </div>
        <div className="mt-5">
          <GuideSteps key={path} steps={steps[path]} />
        </div>
      </Card>

      <PostAnything title="Everything you can post on GoDesi" hasCard={Boolean(business)} />

      <Card>
        <ProfileQuiz initial={(user.profileFacts as Record<string, string>) ?? {}} />
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 bg-amber-50">
        <div className="text-sm text-slate-700">
          <p className="font-bold">🧱 Your founding brick is on the Wall of Fame</p>
          <p className="mt-0.5">
            Every member gets one free desi brick in GoDesi Village, the bottom
            of the wall. Pick the square you like, and it stays yours for life
            as a founding member.
            {brick ? (
              <>
                {" "}
                Yours is placed at row {brick.y / 10 + 1}, column {brick.x / 10 + 1} from
                the left.
              </>
            ) : null}
          </p>
        </div>
        <Link
          href={brick && !brick.picked ? "/walloffame?pick=1" : "/walloffame"}
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600"
        >
          {brick && !brick.picked ? "Pick your spot →" : "See the wall →"}
        </Link>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">Done for now? Everything is on your dashboard.</p>
        <Link
          href="/dashboard"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
        >
          Go to my dashboard →
        </Link>
      </Card>
    </div>
  );
}
