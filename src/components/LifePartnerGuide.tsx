import Link from "next/link";
import type { SinglesMingleEvent } from "@/lib/singlesEvents";

/**
 * Shown when a member picks "Help finding a life partner": guides them on
 * creating and protecting a Rishta (marriage) profile — including family-run
 * profiles — and points them to upcoming singles mingle events.
 */
export function LifePartnerGuide({
  singlesEvents = [],
  hasRishtaProfile = false,
}: {
  singlesEvents?: SinglesMingleEvent[];
  hasRishtaProfile?: boolean;
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-slate-700">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-bold text-rose-950">
            💍 Looking for a life partner? Create a Rishta (marriage) profile
          </p>
          <p className="mt-0.5 text-xs text-rose-900/90">
            GoDesi Rishta is free, reviewed by our team before going live, and
            built for both individuals and families.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link
            href="/rishta/new"
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
          >
            {hasRishtaProfile
              ? "Manage / hide my Rishta profile →"
              : "Create Rishta profile →"}
          </Link>
          <Link
            href="/rishta"
            className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
          >
            Browse Rishta profiles
          </Link>
        </div>
      </div>

      <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
        <li className="rounded-xl border border-rose-200/70 bg-white/85 px-3 py-2">
          <strong className="text-slate-900">1. How to create it:</strong> Open{" "}
          <Link
            href="/rishta/new"
            className="font-semibold text-rose-700 underline"
          >
            Post a Rishta profile
          </Link>{" "}
          and add basic details (first name is enough, birth year, city,
          education, profession, and optional Rashi/Nakshatra for a free 36-guna
          Kundli match). Every profile is reviewed before it appears.
        </li>
        <li className="rounded-xl border border-rose-200/70 bg-white/85 px-3 py-2">
          <strong className="text-slate-900">
            2. How to hide &amp; protect your privacy:
          </strong>{" "}
          Tick <strong>&ldquo;Hide my photo&rdquo;</strong> to show{" "}
          <em>&ldquo;Photo on request&rdquo;</em> instead (logged-out visitors
          never see photos). You can pause or hide your profile anytime with{" "}
          <strong>&ldquo;Hide my profile&rdquo;</strong> — or delete it — from{" "}
          <Link
            href="/rishta/new"
            className="font-semibold text-rose-700 underline"
          >
            your Rishta page
          </Link>
          . Rishta profiles are kept out of Google search, and phone/WhatsApp
          numbers are never shown to logged-out visitors.
        </li>
        <li className="rounded-xl border border-rose-200/70 bg-white/85 px-3 py-2">
          <strong className="text-slate-900">
            3. Family making a profile?
          </strong>{" "}
          Parents, siblings, relatives, or friends can create and manage a
          profile on a loved one&apos;s behalf — just select{" "}
          <strong>Father / mother</strong>, <strong>Brother / sister</strong>,{" "}
          <strong>Relative</strong>, or <strong>Friend</strong> under{" "}
          <em>&ldquo;Profile posted by&rdquo;</em> (with their 18+ consent).
          Use a first name only, keep the photo hidden, and optionally{" "}
          <Link
            href="/dashboard/me"
            className="font-semibold text-rose-700 underline"
          >
            switch off your public personal profile
          </Link>{" "}
          so family details stay protected.
        </li>
      </ul>

      <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-slate-700">
        <p className="font-bold text-amber-950">
          🥂 Singles mingle &amp; matrimony events
        </p>
        {singlesEvents.length ? (
          <>
            <p className="mt-0.5 text-amber-900/90">
              Meet people in person at upcoming singles mingle &amp; matrimony
              events listed on GoDesi:
            </p>
            <ul className="mt-2 space-y-1.5">
              {singlesEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-white px-2.5 py-1.5"
                >
                  <Link
                    href={`/events/${event.slug}`}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    {event.title} →
                  </Link>
                  <span className="text-[11px] text-slate-500">
                    {[event.dateLabel, event.place].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-0.5">
            No singles mingle events are scheduled right now — check{" "}
            <Link
              href="/events?genre=matrimony-meet"
              className="font-semibold text-indigo-700 underline"
            >
              Matrimony &amp; singles events
            </Link>{" "}
            or{" "}
            <Link
              href="/events?q=singles"
              className="font-semibold text-indigo-700 underline"
            >
              search all events
            </Link>{" "}
            for new meetups as they&apos;re added.
          </p>
        )}
        <p className="mt-1.5 text-[11px] text-slate-600">
          Tip: Singles 21+ can also turn on{" "}
          <strong>&ldquo;Open to dating&rdquo;</strong> on a free{" "}
          <Link
            href="/connect/new#my-profile"
            className="font-semibold text-indigo-700 underline"
          >
            GoDesi Connect profile
          </Link>{" "}
          to meet other opted-in singles and qualify for singles-only events.
        </p>
      </div>
    </div>
  );
}
