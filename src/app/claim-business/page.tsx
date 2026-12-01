import type { Metadata } from "next";
import Link from "next/link";
import { cachedCurrentUser } from "@/lib/auth";
import { YouTubeShortEmbed } from "@/components/YouTubeShortEmbed";
import { Card, inputClass } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "How to claim your business on GoDesi — free",
  description:
    "Step-by-step guide to claiming your existing business listing on GoDesi.com for free: find your card, click Claim this business, verify ownership, and manage your page.",
  alternates: { canonical: "/claim-business" },
};

const VIDEO_ID = "u6l4KnKUQuY";
const VIDEO_URL = `https://www.youtube.com/shorts/${VIDEO_ID}`;

const STEPS = [
  {
    title: "Find your business on GoDesi",
    detail:
      "Use the search box below to type your business name or city and open your existing business card.",
  },
  {
    title: "Click “Claim this business” on your card",
    detail:
      "Every unclaimed starter listing has a Claim button right on the page. Click it to get started.",
  },
  {
    title: "Sign in or register free",
    detail:
      "Log in with your email, Google, or Facebook — or create a free GoDesi account in under a minute.",
  },
  {
    title: "Confirm your ownership details",
    detail:
      "Enter your name, role, and business phone or email (or a quick note if your category needs updating, such as Bakery or Restaurant).",
  },
  {
    title: "Manage your card from your Dashboard",
    detail:
      "Once approved, click Dashboard at the top of GoDesi to update your hours, photos, WhatsApp button, category, deals, and QR code anytime.",
  },
];

export default async function ClaimBusinessPage() {
  const user = await cachedCurrentUser();
  const addBusinessHref = user ? "/dashboard/profile" : "/signup?role=BUSINESS";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Free for business owners
        </p>
        <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
          How to claim your business on GoDesi
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Already see your business listed on GoDesi.com? Claiming it is free
          and takes about 2 minutes. Watch the quick video and follow the steps
          below.
        </p>
      </div>

      <Card className="space-y-3 border-indigo-200 bg-indigo-50/50">
        <h2 className="text-base font-bold text-slate-900">
          Step 1 — Search for your business listing
        </h2>
        <form action="/search" className="flex flex-col gap-2 sm:flex-row">
          <input
            name="q"
            type="search"
            required
            placeholder="Type your business name or city (e.g. Edison bakery)"
            className={`${inputClass} bg-white`}
          />
          <button
            type="submit"
            className="whitespace-nowrap rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            🔍 Find my business
          </button>
        </form>
        <p className="text-xs text-slate-600">
          Don&apos;t see your business listed yet?{" "}
          <Link
            href={addBusinessHref}
            className="font-semibold text-indigo-700 underline"
          >
            Add your business free →
          </Link>
        </p>
      </Card>

      <div className="grid gap-6 md:grid-cols-[280px_1fr] md:items-start">
        <div className="mx-auto w-full max-w-[280px] space-y-2">
          <YouTubeShortEmbed
            videoId={VIDEO_ID}
            title="Connecting You With the Desi Community"
          />
          <a
            href={VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-xs font-semibold text-rose-600 hover:underline"
          >
            ▶ Watch on YouTube →
          </a>
        </div>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            5 simple steps to claim your listing
          </h2>
          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-black text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {step.title}
                  </p>
                  <p className="text-sm text-slate-600">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <strong>Need a different category or stuck?</strong> Claim your card
            first — once approved you can edit your category, address, photos,
            and WhatsApp number anytime from your Dashboard. Or call / WhatsApp
            Anil directly at{" "}
            <a href="tel:+17328778585" className="font-bold underline">
              732-877-8585
            </a>
            .
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              href="/search"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Browse directory
            </Link>
            <Link
              href="/howto"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              How to post a new business
            </Link>
            {user?.username ? (
              <span className="inline-flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700">
                <Link
                  href={`/${user.username}`}
                  className="px-3.5 py-2 hover:bg-slate-50"
                >
                  godesi.com/{user.username}
                </Link>
                <Link
                  href="/claim?edit=1"
                  title="Change your GoDesi link"
                  aria-label="Change your GoDesi link"
                  className="border-l border-slate-200 px-2.5 py-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  ✏️
                </Link>
              </span>
            ) : (
              <Link
                href="/claim"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Claim godesi.com/yourname
              </Link>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
