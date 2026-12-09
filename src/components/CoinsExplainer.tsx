import Link from "next/link";
import { Card } from "@/components/ui";

/** Short "what are GoDesi Coins" box for the signup page. */
export function CoinsExplainer() {
  return (
    <Card className="space-y-2 border-amber-200 bg-amber-50/70">
      <h2 className="font-bold text-slate-900">🪙 What are GoDesi Coins?</h2>
      <p className="text-sm text-slate-700">
        GoDesi&apos;s own credit for promoting yourself. Spend them on banners,
        Featured listings and Pro months. They are not cash and can&apos;t be
        withdrawn.
      </p>
      <ul className="space-y-1.5 text-sm text-slate-700">
        <li>
          🎬 <b>Got a code from a GoDesi video?</b> Type it in the box above
          for bonus coins. They arrive when you verify your email, and you can
          spend them once your profile is complete.
        </li>
        <li>
          🎡 <b>Spin the GoDesi wheel</b> every day for more coins.
        </li>
        <li>
          👥 <b>Two-tier referrals:</b> earn coins when friends you invite join
          and grow, and half as much again when their friends do.
        </li>
      </ul>
      <Link href="/rewards" className="text-sm font-semibold text-indigo-600 hover:underline">
        How GoDesi Coins work →
      </Link>
    </Card>
  );
}
