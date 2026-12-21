import Link from "next/link";
import { cachedCurrentUser } from "@/lib/auth";

/** One-line statement of what Godesi is; the full version lives on /about. */
export async function AboutGodesi() {
  const user = await cachedCurrentUser();
  const handle = user?.username ?? null;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
      <h2 className="text-lg font-black text-slate-900 sm:text-xl">What is Godesi?</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">
        GoDesi.com is a free directory and community marketplace for Indian and
        South Asian businesses across the USA and worldwide — including Indian
        sweet shops, mithai and farsan makers, caterers, restaurants, jewelers,
        events, and local deals. Browse for free, order directly via WhatsApp or
        delivery apps, or submit a buyer request without creating an account.
      </p>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
        <Link
          href="/categories/food-catering-sweet-shops"
          className="text-indigo-600 hover:underline"
        >
          Indian Sweet Shops &amp; Snacks
        </Link>
        <Link
          href="/guide/order-indian-sweets-snacks-online-usa"
          className="text-indigo-600 hover:underline"
        >
          Order Indian Sweets Online (USA)
        </Link>
        <Link href="/deals" className="text-indigo-600 hover:underline">
          Deals &amp; offers
        </Link>
        <Link href="/leads/new" className="text-indigo-600 hover:underline">
          Request a service (no signup)
        </Link>
        <Link href="/about" className="text-indigo-600 hover:underline">
          About Godesi
        </Link>
        <Link href="/why-godesi" className="text-indigo-600 hover:underline">
          Everything you get
        </Link>
        {handle ? (
          <span className="inline-flex items-center gap-1.5">
            <Link
              href={`/${handle}`}
              className="text-indigo-600 hover:underline"
            >
              godesi.com/{handle}
            </Link>
            <Link
              href="/claim?edit=1"
              title="Change your GoDesi link"
              aria-label="Change your GoDesi link"
              className="text-slate-500 hover:text-indigo-600"
            >
              ✏️
            </Link>
          </span>
        ) : (
          <Link href="/claim" className="text-indigo-600 hover:underline">
            Claim godesi.com/yourname
          </Link>
        )}
        <Link href="/faq" className="text-indigo-600 hover:underline">
          How it works
        </Link>
        <Link href="/privacy" className="text-indigo-600 hover:underline">
          Privacy policy
        </Link>
        <Link href="/terms" className="text-indigo-600 hover:underline">
          Terms of service
        </Link>
        <Link href="/contact" className="text-indigo-600 hover:underline">
          Contact us
        </Link>
      </div>
    </section>
  );
}
