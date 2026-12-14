"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { claimBusinessSharePointsAction } from "@/app/actions/business";

/**
 * Shown right after a member posts/saves their business card:
 * encourages sharing on X (Twitter) and other social media to earn 10 points.
 */
export function BusinessSharePrompt({
  businessName,
  businessUrl,
  initialClaimed = false,
}: {
  businessName: string;
  businessUrl: string;
  initialClaimed?: boolean;
}) {
  const [claimed, setClaimed] = useState(initialClaimed);
  const [justAwarded, setJustAwarded] = useState(false);
  const [pending, startTransition] = useTransition();

  const shareText = `Check out ${businessName} on GoDesi! #godesi`;
  const encodedUrl = encodeURIComponent(businessUrl);
  const encodedText = encodeURIComponent(shareText);

  const channels = [
    {
      key: "x",
      label: "𝕏 Share on Twitter",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      className: "bg-black text-white hover:bg-slate-800",
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${businessUrl}`)}`,
      className: "bg-emerald-600 text-white hover:bg-emerald-700",
    },
    {
      key: "facebook",
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      className: "bg-[#1877F2] text-white hover:opacity-90",
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      className: "bg-[#0A66C2] text-white hover:opacity-90",
    },
  ];

  const handleShareClick = () => {
    if (claimed || pending) return;
    startTransition(async () => {
      const res = await claimBusinessSharePointsAction();
      if (res.ok) {
        setClaimed(true);
        if (!res.alreadyClaimed) setJustAwarded(true);
      }
    });
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-slate-900">
            📣 Share your business on X (Twitter) &amp; social media — get 10
            points!
          </p>
          <p className="mt-0.5 text-sm text-slate-600">
            Tag <strong>#godesi</strong> so customers on X, WhatsApp, Facebook
            and LinkedIn find your digital card faster.
          </p>
        </div>
        {claimed ? (
          <Link
            href="/dashboard/rewards"
            className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-200"
          >
            {justAwarded
              ? "✅ +10 points added!"
              : "✓ 10 points earned"}
          </Link>
        ) : (
          <span className="shrink-0 rounded-full bg-amber-200 px-3 py-1 text-xs font-bold text-amber-900">
            +10 GoDesi Coins
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {channels.map((ch) => (
          <a
            key={ch.key}
            href={ch.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleShareClick}
            className={`inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-bold transition ${ch.className}`}
          >
            {ch.label}
          </a>
        ))}
      </div>
    </div>
  );
}
