import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  normalizeUsername,
  usernameError,
  usernameIsPromoCode,
} from "@/lib/profiles";
import { ClaimHandleForm } from "@/components/forms/ClaimHandleForm";
import { SignupForm } from "@/components/forms/SignupForm";
import { SocialSignIn } from "@/components/SocialSignIn";
import { HandleClaim } from "@/components/HandleClaim";
import { Alert, Card } from "@/components/ui";
import { DealsAndShopStrip } from "@/components/DealsAndShopStrip";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Claim your Godesi name",
  description:
    "Get godesi.com/yourname free: your own page with photos, services, WhatsApp button and QR code. First come, first served.",
  alternates: { canonical: "/claim" },
};

const PERKS = [
  "Your own short link — godesi.com/yourname — free forever",
  "A QR code for your visiting cards, flyers and shop window",
  "A WhatsApp button so customers message you directly",
  "Listed in the directory, so people searching your trade find you",
];

export default async function ClaimPage({
  searchParams,
}: {
  searchParams: { u?: string; edit?: string };
}) {
  const handle = normalizeUsername(searchParams.u ?? "");
  const invalid = handle
    ? (usernameError(handle) ??
      ((await usernameIsPromoCode(handle)) ? "That username is reserved." : null))
    : null;
  const owner =
    handle && !invalid
      ? await db.user.findUnique({
          where: { username: handle },
          select: { id: true },
        })
      : null;
  const user = await getCurrentUser();
  const mine = owner !== null && user !== null && owner.id === user.id;
  const currentHandle = user?.username ?? null;
  const editOpen = searchParams.edit === "1";

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-4">
      {!handle || invalid ? (
        currentHandle && !invalid ? (
          <>
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">
              Already claimed
            </p>
            <h1 className="text-3xl font-black">
              godesi.com/<span className="text-indigo-600">{currentHandle}</span>{" "}
              is your page
            </h1>
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/${currentHandle}`}
                  className="text-base font-bold text-indigo-600 hover:underline"
                >
                  Open godesi.com/{currentHandle} →
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Go to Dashboard
                </Link>
              </div>
              <details
                open={editOpen}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <summary className="cursor-pointer select-none text-sm font-bold text-slate-800 hover:text-indigo-700">
                  ✏️ Not happy with godesi.com/{currentHandle}? Change your name
                </summary>
                <p className="mt-2 mb-3 text-xs text-slate-600">
                  Pick a new name below to check if it&apos;s available. Your
                  old link will be released once you switch.
                </p>
                <HandleClaim tone="plain" />
              </details>
            </Card>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-black">Claim your Godesi name</h1>
            {invalid ? <Alert>{invalid}</Alert> : null}
            <p className="text-slate-600">
              Pick the name you want at the end of the link. First come, first
              served.
            </p>
            <HandleClaim tone="plain" />
          </>
        )
      ) : owner && !mine ? (
        <>
          <h1 className="text-3xl font-black">
            godesi.com/{handle} is already taken
          </h1>
          <p className="text-slate-600">
            Someone got there first. Try another spelling, add your city or your
            trade — <strong>{handle}-nj</strong>, <strong>{handle}-events</strong>.
          </p>
          <HandleClaim tone="plain" />
          <Link
            href={`/${handle}`}
            className="inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            See whose page it is →
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">
            {mine ? "Yours" : "Available"}
          </p>
          <h1 className="text-3xl font-black">
            godesi.com/<span className="text-indigo-600">{handle}</span>{" "}
            {mine ? "is your page" : "is yours to take"}
          </h1>
          <ul className="space-y-1 text-sm text-slate-700">
            {PERKS.map((perk) => (
              <li key={perk}>✅ {perk}</li>
            ))}
          </ul>

          <Card>
            {user ? (
              <>
                <h2 className="mb-2 text-lg font-bold">
                  {mine
                    ? "This one is already yours"
                    : currentHandle
                      ? `Switch from godesi.com/${currentHandle}`
                      : "One tap and it is yours"}
                </h2>
                {mine ? (
                  <div className="space-y-4">
                    <Link
                      href={`/${handle}`}
                      className="inline-block font-semibold text-indigo-600 hover:underline"
                    >
                      Open godesi.com/{handle} →
                    </Link>
                    <details className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <summary className="cursor-pointer select-none text-sm font-bold text-slate-800 hover:text-indigo-700">
                        ✏️ Change your GoDesi name
                      </summary>
                      <div className="mt-3">
                        <HandleClaim tone="plain" />
                      </div>
                    </details>
                  </div>
                ) : (
                  <ClaimHandleForm
                    handle={handle}
                    currentHandle={currentHandle}
                  />
                )}
              </>
            ) : (
              <>
                <h2 className="mb-1 text-lg font-bold">
                  Create your free account to hold it
                </h2>
                <p className="mb-3 text-sm text-slate-500">
                  Nobody else can take godesi.com/{handle} once it is on your
                  account.
                </p>
                <SocialSignIn
                  next={`/claim?u=${encodeURIComponent(handle)}`}
                  verb="Sign up"
                />
                <SignupForm handle={handle} />
              </>
            )}
          </Card>

          {user ? null : (
            <p className="text-sm text-slate-600">
              Already a member?{" "}
              <Link
                href={`/login?next=${encodeURIComponent(`/claim?u=${handle}`)}`}
                className="font-semibold text-indigo-600"
              >
                Sign in and claim it
              </Link>
            </p>
          )}
        </>
      )}

      <DealsAndShopStrip />
    </div>
  );
}
