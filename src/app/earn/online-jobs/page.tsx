import type { Metadata } from "next";
import { Card, LinkButton } from "@/components/ui";
import { EarnIdeaList } from "@/components/EarnIdeaList";
import { EarnBackLink, EarnSubnav } from "@/components/EarnSubnav";
import { siteUrl } from "@/lib/format";
import { EARN_CATEGORIES } from "@/lib/earnIdeas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Online jobs & flexible work from home — ideas and openings | GoDesi",
  description:
    "Remote and flexible-hours work ideas — freelancing, tutoring, virtual assistant, customer support, telecalling, delivery and more — with links to GoDesi jobs and gigs.",
  alternates: { canonical: `${siteUrl()}/earn/online-jobs` },
};

const REMOTE_IDEAS = EARN_CATEGORIES.flatMap((category) =>
  category.ideas.filter((idea) => idea.remote),
);

const SAFETY_TIPS = [
  "A real employer never asks you to pay for training, equipment or a “starter kit”.",
  "Never deposit a cheque and send part of the money back — that is a common scam.",
  "Be careful with jobs that only talk on chat apps and never on a video call.",
  "Don't share your Social Security or bank details until you have a written offer.",
  "If the pay sounds too good for the work, ask questions before you start.",
];

export default function OnlineJobsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EarnBackLink />
      <section className="rounded-3xl bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500 px-5 py-8 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
          GoDesi Money &amp; Side Hustles
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          Online jobs &amp; flexible work 🏠
        </h1>
        <p className="mt-3 max-w-2xl text-white/90">
          Work you can do from home or in your own hours. Find openings on
          GoDesi Jobs, or package a skill as a fixed-price gig.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <LinkButton href="/jobs" variant="secondary">
            Browse jobs
          </LinkButton>
          <LinkButton href="/gigs" variant="secondary">
            Browse gigs
          </LinkButton>
        </div>
      </section>

      <Card>
        <h2 className="text-lg font-black text-slate-900">
          💻 Remote and flexible work ideas
        </h2>
        <EarnIdeaList ideas={REMOTE_IDEAS} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="text-base font-black text-slate-900">💼 Looking for work?</h2>
          <p className="mt-1 text-sm text-slate-600">
            GoDesi Jobs lists community openings — telecalling, nanny, office,
            delivery and remote roles.
          </p>
          <LinkButton href="/jobs" className="mt-3">
            See open jobs
          </LinkButton>
        </Card>
        <Card>
          <h2 className="text-base font-black text-slate-900">🛠️ Sell a skill</h2>
          <p className="mt-1 text-sm text-slate-600">
            Turn what you do well into a gig — “logo in 48 hours for $40”
            sells better than “design services”.
          </p>
          <LinkButton href="/gigs" className="mt-3">
            Browse and sell gigs
          </LinkButton>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-black text-slate-900">
          🛡️ Spot work-from-home scams
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {SAFETY_TIPS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </Card>

      <EarnSubnav current="/earn/online-jobs" />

      <p className="px-1 text-xs text-slate-500">
        Ideas are educational, not income promises. Companies and apps named
        here are not GoDesi partners.
      </p>
    </div>
  );
}
