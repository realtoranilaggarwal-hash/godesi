import Link from "next/link";
import { setPersonalProfileHiddenAction } from "@/app/actions/profile";

const STEPS = [
  "Pick your category and city",
  "Add WhatsApp, photos and prices",
  "Share your page and QR card",
];

/** Show or hide the personal profile, in one tap. */
export function PersonalProfileChoice({
  hidden,
  hasBusiness,
}: {
  hidden: boolean;
  hasBusiness: boolean;
}) {
  const choice = (value: "0" | "1", label: string, active: boolean) => (
    <button
      type="submit"
      name="hidden"
      value={value}
      aria-pressed={active}
      className={
        active
          ? "rounded-xl bg-indigo-600 px-3 py-2 text-sm font-bold text-white"
          : "rounded-xl border border-indigo-300 bg-white px-3 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
      }
    >
      {active ? "✓ " : ""}
      {label}
    </button>
  );
  return (
    <form
      action={setPersonalProfileHiddenAction}
      className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950"
    >
      <p className="font-bold">
        👤 Do you want people to see your personal profile?
      </p>
      <p className="mt-1">
        Working a job and running a business on the side? On GoDesi you can
        hide your personal profile and show only your business. You can change
        this anytime.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {choice("0", "Keep it visible", !hidden)}
        {choice("1", "Hide it, show only my business", hidden)}
      </div>
      {hidden && !hasBusiness ? (
        <p className="mt-2 text-xs text-indigo-800">
          Until you make your business profile, visitors see &ldquo;This member
          keeps their personal profile private&rdquo;.
        </p>
      ) : null}
    </form>
  );
}

/**
 * For members who joined but have no business or professional profile yet:
 * the two ways to make one, and the personal-profile privacy question.
 */
export function BusinessProfileGuide({
  name,
  hidden,
}: {
  name: string;
  hidden: boolean;
}) {
  const first = name.trim().split(/\s+/)[0] || "Hi";
  return (
    <section className="space-y-4 rounded-3xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-5">
      <div>
        <h2 className="text-lg font-black text-emerald-950">
          🏢 {first}, make your free business profile: 2 minutes
        </h2>
        <p className="mt-1 text-sm text-emerald-900">
          Photographer, DJ, realtor, tutor or shop owner? Your business profile
          is what customers find on GoDesi and Google, with your WhatsApp,
          photos, prices and reviews. Your personal profile is about you as a
          person.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/dashboard/profile?type=professional"
          className="rounded-2xl bg-emerald-600 p-3 text-white shadow-sm hover:bg-emerald-700"
        >
          <span className="block font-bold">🎓 I offer a service myself</span>
          <span className="block text-xs text-white/90">
            Photographer, DJ, makeup artist, realtor, tutor, consultant…
          </span>
        </Link>
        <Link
          href="/dashboard/profile"
          className="rounded-2xl bg-orange-500 p-3 text-white shadow-sm hover:bg-orange-600"
        >
          <span className="block font-bold">🏪 I have a shop or company</span>
          <span className="block text-xs text-white/90">
            Restaurant, store, agency, salon, studio…
          </span>
        </Link>
      </div>
      <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-emerald-900">
        {STEPS.map((step, index) => (
          <li key={step}>
            {index + 1}. {step}
          </li>
        ))}
      </ol>
      <PersonalProfileChoice hidden={hidden} hasBusiness={false} />
    </section>
  );
}
