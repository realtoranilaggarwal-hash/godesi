import Link from "next/link";

/** Step-by-step help shown next to the claim button on unclaimed listings. */
export function ClaimSteps({ signedIn }: { signedIn: boolean }) {
  return (
    <details className="rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-700" open>
      <summary className="cursor-pointer font-bold text-amber-900">
        📝 How to claim this business, step by step
      </summary>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>
          {signedIn ? (
            "You're signed in, so you're ready."
          ) : (
            <>
              <Link href="/signup" className="font-semibold underline">
                Sign up free
              </Link>{" "}
              or log in. Don&apos;t make a new business card: each account owns one business, and
              this page is already yours to claim.
            </>
          )}
        </li>
        <li>
          Tap <strong>&ldquo;Is this your business? Claim it&rdquo;</strong> below.
        </li>
        <li>
          Write how you&apos;re connected, e.g. &ldquo;I&apos;m the owner, our shop is at…&rdquo;,
          and add your phone number so we can check.
        </li>
        <li>
          Tap <strong>Submit claim</strong>. GoDesi checks it and emails you when the page is yours.
        </li>
        <li>
          Then open{" "}
          <Link href="/dashboard/profile" className="font-semibold underline">
            My profile
          </Link>{" "}
          to fix anything: <strong>wrong category</strong> (e.g. Food → Bakers &amp; Cakes), name,
          address, hours, photos, WhatsApp and website.
        </li>
      </ol>
    </details>
  );
}
