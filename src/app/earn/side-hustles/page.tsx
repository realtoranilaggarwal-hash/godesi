import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { EarnIdeaList } from "@/components/EarnIdeaList";
import { EarnBackLink, EarnSubnav } from "@/components/EarnSubnav";
import { siteUrl } from "@/lib/format";
import { EARN_CATEGORIES, EARN_IDEA_COUNT } from "@/lib/earnIdeas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${EARN_IDEA_COUNT} side hustle ideas — online, flexible, digital & desi community | GoDesi`,
  description:
    "65 side hustle ideas in five groups: work-from-home income, flexible gigs, digital business, money-saving and desi community opportunities — with links to start on GoDesi.",
  alternates: { canonical: `${siteUrl()}/earn/side-hustles` },
};

export default function SideHustlesPage() {
  let start = 1;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <EarnBackLink />
      <section className="rounded-3xl bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 px-5 py-8 text-white sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/80">
          GoDesi Money &amp; Side Hustles
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          {EARN_IDEA_COUNT} side hustle ideas 💡
        </h1>
        <p className="mt-3 max-w-2xl text-white/90">
          Five groups, from work-from-home income to opportunities inside the
          desi community. Start with one idea that fits your skills and your
          week.
        </p>
      </section>

      <nav aria-label="Jump to a group" className="flex flex-wrap gap-2">
        {EARN_CATEGORIES.map((category) => (
          <a
            key={category.id}
            href={`#${category.id}`}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-indigo-300"
          >
            {category.icon} {category.title}
          </a>
        ))}
      </nav>

      {EARN_CATEGORIES.map((category) => {
        const first = start;
        start += category.ideas.length;
        return (
          <Card key={category.id} id={category.id}>
            <h2 className="text-lg font-black text-slate-900">
              {category.icon} {category.title}
            </h2>
            <EarnIdeaList ideas={category.ideas} start={first} />
          </Card>
        );
      })}

      <Card>
        <h2 className="text-lg font-black text-slate-900">
          How to choose the right one
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Start with a skill you already have; learning and earning at once is slow.</li>
          <li>Count real costs — fuel, fees, supplies, taxes — before counting profit.</li>
          <li>Check the hours: some ideas pay quickly, others take months to grow.</li>
          <li>Read the terms of any app or program before you sign up.</li>
          <li>Side income is usually taxable; keep simple records from day one.</li>
        </ul>
      </Card>

      <EarnSubnav current="/earn/side-hustles" />

      <p className="px-1 text-xs text-slate-500">
        Ideas are educational, not income promises — results depend on your
        effort and market. Apps and companies named here are not GoDesi
        partners unless a link is labelled. See our{" "}
        <Link href="/earn/affiliate-programs" className="underline">
          affiliate disclosure
        </Link>
        .
      </p>
    </div>
  );
}
