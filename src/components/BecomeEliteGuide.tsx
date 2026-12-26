import Link from "next/link";
import { Card } from "@/components/ui";

export function BecomeEliteGuide({
  eliteSlug,
  username,
  compact = false,
}: {
  eliteSlug?: string | null;
  username?: string | null;
  compact?: boolean;
}) {
  if (eliteSlug) {
    return (
      <Card className="border-amber-300 bg-gradient-to-r from-amber-50 via-white to-rose-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-amber-950">
              ⭐ You are recognized in GoDesi Elite (Desi Who&apos;s Who)
            </p>
            <p className="text-xs text-amber-900/80">
              Your ⭐ Elite star badge is live on your personal profile photo and linked with your business card.
            </p>
          </div>
          <Link
            href={`/desi-elite/${eliteSlug}`}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:brightness-105"
          >
            View Elite Profile →
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-amber-300 bg-gradient-to-br from-amber-50 via-white to-rose-50">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-black uppercase tracking-wide text-amber-700">
            🏆 GoDesi Elite · Desi Who&apos;s Who
          </p>
          <h2 className={compact ? "text-base font-black text-slate-900" : "text-lg font-black text-slate-900"}>
            Earn the ⭐ Elite Star on Your Profile
          </h2>
          <p className="text-sm text-slate-700">
            Your personal GoDesi page{username ? ` (godesi.com/${username})` : ""} works like your{" "}
            <strong>about.me</strong> hub. Share what you&apos;ve built, your{" "}
            <strong>YouTube channel/videos, books, press, awards, and social links</strong> — then apply for{" "}
            <strong>GoDesi Elite</strong>. Our admin team reviews every submission and, once approved, adds the{" "}
            <strong>⭐ Elite star badge</strong> to your profile photo and publishes your Desi Who&apos;s Who feature.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/dashboard/me"
            className="rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-50"
          >
            ✏️ Complete My Profile
          </Link>
          <Link
            href="/desi-elite/apply"
            className="rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:brightness-105"
          >
            ⭐ Apply for Elite →
          </Link>
        </div>
      </div>
    </Card>
  );
}
