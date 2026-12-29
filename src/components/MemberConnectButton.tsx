"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleMemberConnectAction } from "@/app/actions/profile";

export function MemberConnectButton({
  targetUserId,
  initialConnected,
  initialCount,
  signedIn,
  loginNextPath,
  eliteSlug,
  compact = false,
}: {
  targetUserId: string;
  initialConnected: boolean;
  initialCount: number;
  signedIn: boolean;
  loginNextPath: string;
  eliteSlug?: string | null;
  compact?: boolean;
}) {
  const [connected, setConnected] = useState(initialConnected);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(loginNextPath)}`}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 font-bold text-indigo-800 hover:bg-indigo-100 ${
          compact ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-xs"
        }`}
      >
        🤝 Connect / Follow{count > 0 ? ` · ${count}` : ""}
      </Link>
    );
  }

  function handleToggle() {
    setError(null);
    startTransition(async () => {
      const res = await toggleMemberConnectAction(targetUserId, eliteSlug);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (typeof res.connected === "boolean") setConnected(res.connected);
      if (typeof res.followerCount === "number") setCount(res.followerCount);
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={handleToggle}
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold transition disabled:opacity-60 ${
          compact ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-xs"
        } ${
          connected
            ? "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            : "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
        }`}
      >
        {pending
          ? "Updating…"
          : connected
            ? `✓ Connected${count > 0 ? ` · ${count}` : ""}`
            : `🤝 Connect / Follow${count > 0 ? ` · ${count}` : ""}`}
      </button>
      {error ? <span className="text-[11px] font-semibold text-red-600">{error}</span> : null}
    </span>
  );
}
