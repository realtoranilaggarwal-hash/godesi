import Link from "next/link";
import { Card } from "@/components/ui";

/**
 * Motivating "Did you know?" card shown below member profiles & in /dashboard/me:
 * highlights GoDesi Farmaish (singers self-nomination), GoDesi Elite
 * self-nomination, and GoDesi Connect — with a 24-hour bonus GoDesi Coins callout.
 */
export function ProfileDidYouKnowBonus({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <Card className="border-amber-300 bg-gradient-to-br from-amber-50 via-white to-fuchsia-50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-white shadow-sm">
            ⚡ 24-Hour Bonus GoDesi Coins
          </span>
          <h2 className="mt-1.5 text-base font-black text-slate-900 sm:text-lg">
            ✨ Did you know? Take your GoDesi profile further today
          </h2>
        </div>
        <Link
          href="/rewards"
          className="text-xs font-bold text-indigo-700 underline"
        >
          See rewards &amp; coins →
        </Link>
      </div>

      <p className="mt-1 text-xs text-slate-700 sm:text-sm">
        Complete any of the 3 opportunities below within{" "}
        <strong className="text-rose-700">24 hours of joining GoDesi</strong> to
        automatically earn{" "}
        <strong>+25 bonus GoDesi Coins each</strong> and get featured across
        the Desi community:
      </p>

      <div
        className={`mt-3 grid gap-2.5 ${
          compact ? "sm:grid-cols-3" : "sm:grid-cols-3"
        }`}
      >
        <Link
          href="/farmaish/new"
          className="group flex flex-col justify-between rounded-xl border border-fuchsia-200 bg-white p-3 shadow-sm transition hover:border-fuchsia-400 hover:bg-fuchsia-50/40"
        >
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-fuchsia-700">
              🎤 GoDesi Farmaish — Now Live!
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              Singers: Nominate Yourself
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Launch your free QR song-request board, receive live tips &amp;
              votes, and qualify for{" "}
              <strong>Best Singer Awards 2027</strong>.
            </p>
          </div>
          <span className="mt-2 text-xs font-black text-fuchsia-700 group-hover:underline">
            Nominate as singer →
          </span>
        </Link>

        <Link
          href="/desi-elite/apply"
          className="group flex flex-col justify-between rounded-xl border border-amber-200 bg-white p-3 shadow-sm transition hover:border-amber-400 hover:bg-amber-50/40"
        >
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-amber-700">
              ⭐ GoDesi Elite — Who&apos;s Who
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              Nominate Yourself for Elite
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Founders, doctors, realtors, creators &amp; community leaders —
              submit your profile for the gold ⭐ Elite star badge.
            </p>
          </div>
          <span className="mt-2 text-xs font-black text-amber-700 group-hover:underline">
            Apply / nominate →
          </span>
        </Link>

        <Link
          href="/connect/new"
          className="group flex flex-col justify-between rounded-xl border border-indigo-200 bg-white p-3 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50/40"
        >
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-indigo-700">
              🤝 GoDesi Connect
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              Create Your Connect Profile
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Meet local Desis for friendship, networking, events, or a life
              partner — takes 60 seconds and earns bonus coins.
            </p>
          </div>
          <span className="mt-2 text-xs font-black text-indigo-700 group-hover:underline">
            Create Connect profile →
          </span>
        </Link>
      </div>
    </Card>
  );
}
