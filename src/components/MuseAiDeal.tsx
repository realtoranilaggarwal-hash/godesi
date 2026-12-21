import Link from "next/link";

const MUSE_JOIN_URL = "https://muse.ai/join";
const MUSE_REFERRAL_CODE = "UQ714T";

/** Featured Muse by Meta personal AI agent referral deal, shown on /deals. */
export function MuseAiDeal() {
  return (
    <section
      aria-label="Muse by Meta AI agent deal"
      className="flex flex-col gap-4 rounded-3xl border border-indigo-300 bg-gradient-to-r from-slate-950 via-indigo-950 to-violet-900 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-indigo-200">
          <span>🤖 AI Tool Deal · Muse from Meta</span>
          <span className="font-normal text-slate-300">· Referral link</span>
        </div>
        <h2 className="text-lg font-black sm:text-xl">
          Try Muse — Your Personal AI Agent + 1 Billion Bonus Tokens
        </h2>
        <p className="text-sm text-indigo-100">
          Give Muse a goal or everyday task and it handles the rest — from
          finances and health to shopping and staying on top of the people you
          care about. Works on iOS, Android, and web.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="rounded-lg border border-amber-300/60 bg-amber-400/15 px-2.5 py-1 font-mono font-bold tracking-wider text-amber-200">
            Code: {MUSE_REFERRAL_CODE}
          </span>
          <span className="text-indigo-200">
            Redeem in Settings within 48 hours of joining — we both get 1
            billion Muse tokens.
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        <a
          href={MUSE_JOIN_URL}
          target="_blank"
          rel="noopener noreferrer sponsored nofollow"
          className="inline-flex items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-300"
        >
          Join Muse AI →
        </a>
        <Link
          href="/blog/muse-ai-personal-agent-1-billion-tokens-deal"
          className="text-xs font-semibold text-indigo-200 underline hover:text-white"
        >
          What is Muse &amp; how it helps →
        </Link>
      </div>
    </section>
  );
}
