import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/format";
import { effectivePlan, PLANS } from "@/lib/plans";
import { Alert, Badge, Card } from "@/components/ui";
import { founderBrick } from "@/lib/memberBricks";
import { wallet } from "@/lib/rewardsQueries";
import { BusinessNextSteps } from "@/components/BusinessNextSteps";
import { CompletionBar } from "@/components/CompletionBar";
import { profileCompletion } from "@/lib/profileCompletion";
import {
  BusinessProfileGuide,
  PersonalProfileChoice,
} from "@/components/BusinessProfileGuide";
import { BecomeEliteGuide } from "@/components/BecomeEliteGuide";
import { extractBirthMonth } from "@/lib/birthMonthProfile";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: {
    saved?: string;
    business?: string;
    posted?: string;
    upgraded?: string;
    verified?: string;
    password?: string;
    me?: string;
  };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "MODERATOR" && !searchParams.me) redirect("/admin/content");

  const plan = effectivePlan(user);

  const business = await db.business.findUnique({
    where: { ownerId: user.id },
  });

  const [balance, eventCount, leadCount, adCount, brick, completion, eliteEntry] =
    await Promise.all([
      wallet(user.id),
      db.event.count({ where: { organizerId: user.id } }),
      db.lead.count({ where: { clientId: user.id } }),
      db.banner.count({ where: { advertiserId: user.id } }),
      founderBrick(user.id),
      profileCompletion(user.id),
      db.eliteEntry.findFirst({
        where: { userId: user.id, status: "PUBLISHED" },
        orderBy: [{ rankCents: "desc" }, { publishedAt: "desc" }],
        select: { slug: true },
      }),
    ]);

  const manage: Box[] = [
    {
      href: "/dashboard/me",
      icon: "🙋",
      label: "My personal profile",
      note: user.username ? `godesi.com/${user.username}` : "Pick your name",
    },
    {
      href: "/dashboard/profile",
      icon: "🏪",
      label: "My business card",
      note: business ? business.name : "Not made yet · free",
    },
    ...(business
      ? [
          {
            href: "/dashboard/card",
            icon: "🪪",
            label: "Digital card & QR",
            note: "Share or download",
          },
        ]
      : []),
    {
      href: "/dashboard/tickets?tab=events",
      icon: "🎟️",
      label: "My events",
      note: countNote(eventCount, "event"),
    },
    {
      href: "/dashboard/listings",
      icon: "🗂️",
      label: "My posts & listings",
      note: "Rooms, sales, homes",
    },
    {
      href: "/dashboard/ads",
      icon: "📣",
      label: "My ads",
      note: countNote(adCount, "ad"),
    },
    {
      href: "/dashboard/requirements",
      icon: "📋",
      label: "My requirements",
      note: countNote(leadCount, "requirement"),
    },
    {
      href: "/dashboard/card-leads",
      icon: "📥",
      label: "Card leads",
      note: "People who contacted you",
    },
    {
      href: "/dashboard/stats",
      icon: "📊",
      label: "Page stats",
      note: "Last 30 days",
    },
    {
      href: "/dashboard/rewards",
      icon: "🎁",
      label: "Rewards",
      note: `${balance.balance} points`,
    },
    {
      href: "/dashboard/perks",
      icon: "🎉",
      label: "Member perks",
      note: "Ebooks, briefing, offers",
    },
    {
      href: "/dashboard/plan",
      icon: "⭐",
      label: "My plan",
      note: PLANS[plan].name,
    },
  ];

  const post: Box[] = [
    { href: "/dashboard/post/event", icon: "🎟️", label: "Event" },
    {
      href: "/dashboard/post/property-sale",
      icon: "🛍️",
      label: "Classified",
      note: "Sale, rent, rooms",
    },
    { href: "/chatter", icon: "💬", label: "Chatter / wall post" },
    { href: "/dashboard/post/news", icon: "📰", label: "News" },
    {
      href: "/dashboard/post/requirement",
      icon: "📋",
      label: "Requirement",
      note: "Get quotes",
    },
    { href: "/dashboard/post/job", icon: "💼", label: "Job" },
    { href: "/dashboard/gigs", icon: "🛠️", label: "Gig" },
    { href: "/post", icon: "➕", label: "More…" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hi {user.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-600">
            Plan:{" "}
            <Badge tone={plan === "FREE" ? "slate" : "indigo"}>
              {PLANS[plan].name}
            </Badge>
            {user.planExpiresAt && plan !== "FREE"
              ? ` · renews ${user.planExpiresAt.toLocaleDateString("en-IN")}`
              : null}
          </p>
        </div>
      </div>

      {completion && completion.completion.percent < 100 ? (
        <div className="space-y-2">
          <CompletionBar completion={completion.completion} />
          <Link href="/start" className="inline-block text-sm font-bold text-indigo-700 hover:underline">
            Open the step-by-step guide →
          </Link>
        </div>
      ) : null}

      {business ? null : (
        <BusinessProfileGuide
          name={user.name}
          hidden={user.personalProfileHidden}
        />
      )}

      <BecomeEliteGuide eliteSlug={eliteEntry?.slug} username={user.username} />

      {!extractBirthMonth(user.profileFacts) ? (
        <Link
          href="/dashboard/me#birth-month"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-950 hover:bg-purple-100"
        >
          <span>
            <b>🎂 Add your birth month for your personality &amp; daily horoscope.</b>{" "}
            Pick the month you were born and we&apos;ll automatically show your
            nature &amp; updated daily horoscope on your profile.
          </span>
          <span className="font-black text-purple-800">Add birth month →</span>
        </Link>
      ) : null}

      {brick && !brick.picked ? (
        <Link
          href="/walloffame?pick=1"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 hover:bg-emerald-100"
        >
          <span>
            <b>🏡 Pick your spot on the Wall of Fame.</b> Your free brick is
            in GoDesi Village: choose the square you like.
          </span>
          <span className="font-black">Pick my spot →</span>
        </Link>
      ) : null}

      {searchParams.verified ? (
        <Alert tone="success">Email verified — thanks!</Alert>
      ) : null}
      {searchParams.password === "reset" ? (
        <Alert tone="success">New password saved — you are signed in.</Alert>
      ) : null}
      {searchParams.business && business ? (
        <Card className="border-emerald-200 bg-emerald-50">
          <h2 className="text-lg font-black text-emerald-900">
            {business.status === "APPROVED"
              ? "✅ Your business is live on Godesi — free"
              : "✅ Your business is saved — it goes live once you verify your email"}
          </h2>
          <p className="mt-1 text-sm text-emerald-800">
            {business.status === "APPROVED"
              ? "People can find you in search, in your city and in your category right now. There is nothing to pay."
              : "Verify your email and it publishes straight away — no waiting for us to approve it, and nothing to pay."}
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-emerald-900">
            <Link href={`/business/${business.slug}`} className="underline">
              See my page
            </Link>
            <Link href="/dashboard/media" className="underline">
              Add photos
            </Link>
            {business.status === "APPROVED" ? null : (
              <Link href="/verify-email" className="underline">
                Verify my email
              </Link>
            )}
            <Link href="/upgrade" className="underline opacity-80">
              Optional: paid boost
            </Link>
          </div>
          <div className="mt-3">
            <PersonalProfileChoice
              hidden={user.personalProfileHidden}
              hasBusiness
            />
          </div>
        </Card>
      ) : null}
      {searchParams.saved ? (
        <Alert tone="success">Profile saved.</Alert>
      ) : null}
      {business && (searchParams.business || searchParams.saved) ? (
        <BusinessNextSteps
          showOffer={Boolean(searchParams.business)}
          businessName={business.name}
          businessUrl={`${siteUrl()}/business/${business.slug}`}
          shareClaimed={Boolean(
            await db.pointsEntry.findUnique({
              where: {
                uniqueKey: `${user.id}:ADJUSTMENT:business-share:${business.id}`,
              },
              select: { id: true },
            }),
          )}
        />
      ) : null}
      {searchParams.posted ? (
        <Alert tone="success">Requirement posted.</Alert>
      ) : null}
      {searchParams.upgraded ? (
        <Alert tone="success">
          You are now on the {searchParams.upgraded} plan.
        </Alert>
      ) : null}

      <BoxGrid title="Manage" boxes={manage} />
      <BoxGrid title="Post on GoDesi" boxes={post} />
    </div>
  );
}

type Box = { href: string; icon: string; label: string; note?: string };

function countNote(count: number, noun: string) {
  return count ? `${count} ${noun}${count === 1 ? "" : "s"}` : `No ${noun}s yet`;
}

function BoxGrid({ title, boxes }: { title: string; boxes: Box[] }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-base font-bold text-slate-900">{title}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {boxes.map((box) => (
          <li key={box.href + box.label}>
            <Link
              href={box.href}
              className="flex h-full items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              <span aria-hidden className="text-xl leading-none">
                {box.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-900">
                  {box.label}
                </span>
                {box.note ? (
                  <span className="block truncate text-xs text-slate-500">
                    {box.note}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
