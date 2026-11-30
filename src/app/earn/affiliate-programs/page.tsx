import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { EarnPartnerOffers } from "@/components/EarnPartnerOffers";
import { EarnBackLink, EarnSubnav } from "@/components/EarnSubnav";
import { siteUrl } from "@/lib/format";
import {
  AFFILIATE_DISCLOSURE,
  AFFILIATE_NETWORKS,
  PROGRAMS_TO_INVESTIGATE,
} from "@/lib/earnIdeas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Affiliate programs — how affiliate earning works | GoDesi",
  description:
    "How affiliate marketing works, the big affiliate networks to look at (Awin, CJ Affiliate, Impact, FlexOffers), and GoDesi's current partner offers.",
  alternates: { canonical: `${siteUrl()}/earn/affiliate-programs` },
};

const STEPS = [
  "You join a company's affiliate program, usually free, directly or through a network.",
  "The company gives you a personal tracking link.",
  "You share it in honest content — a review, a video, a newsletter, a WhatsApp group.",
  "When someone buys or signs up through your link, the company pays you a commission.",
  "Payment arrives after the network's holding period and once you pass its minimum.",
];

export default function AffiliateProgramsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EarnBackLink />
      <section className="rounded-3xl bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 px-5 py-8 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
          GoDesi Money &amp; Side Hustles
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          Affiliate programs 🤝
        </h1>
        <p className="mt-3 max-w-2xl text-white/90">
          Earn a commission by recommending products you actually use. Here is
          how it works, where to find programs, and the partner offers live on
          GoDesi today.
        </p>
      </section>

      <Card>
        <h2 className="text-lg font-black text-slate-900">How affiliate earning works</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          The US Federal Trade Commission expects you to tell readers clearly
          when a link pays you. A short “partner link” note next to the link
          is enough.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-black text-slate-900">Affiliate networks to look at</h2>
        <p className="mt-1 text-sm text-slate-600">
          A network lets you apply to many brands with one account and one
          payout.
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {AFFILIATE_NETWORKS.map((network) => (
            <li key={network.name} className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
              <a
                href={network.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-sm font-bold text-indigo-700 hover:underline"
              >
                {network.name} ↗
              </a>
              <p className="mt-0.5 text-sm text-slate-600">{network.blurb}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-black text-slate-900">Programs to investigate</h2>
        <p className="mt-1 text-sm text-slate-600">
          Companies people often ask about. Look up each one&apos;s own
          program terms before you join.
        </p>
        <p className="mt-2 text-sm font-semibold text-slate-800">
          {PROGRAMS_TO_INVESTIGATE.join(" • ")}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          These are prospects only, not confirmed GoDesi programs: GoDesi has
          no partnership with them and is not paid for naming them.
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-black text-slate-900">📣 Live partner offers on GoDesi</h2>
        <EarnPartnerOffers />
      </Card>

      <EarnSubnav current="/earn/affiliate-programs" />

      <p className="px-1 text-xs text-slate-500">
        {AFFILIATE_DISCLOSURE} Guides are educational, not income promises.
      </p>
    </div>
  );
}
