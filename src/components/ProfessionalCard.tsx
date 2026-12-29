import Link from "next/link";
import type { ProfessionalCardData } from "@/lib/professionalsQueries";
import { thumbImage } from "@/lib/proxyImage";
import { Card } from "@/components/ui";
import { properName } from "@/lib/names";
import { ELITE_BADGES, readEliteBooking } from "@/lib/elite";

/** Portrait, level, what they do, business/elite links, connections, and skills. */
export function ProfessionalCard({
  person,
}: {
  person: ProfessionalCardData;
}) {
  const elite = person.eliteEntries?.[0] ?? null;
  const eliteBadge = elite ? ELITE_BADGES[elite.badge] : null;
  const booking = elite ? readEliteBooking(elite.storySheet) : null;
  const approvedBusiness =
    person.business?.status === "APPROVED" ? person.business : null;
  const connectionCount = person._count?.chatterFollowers ?? 0;
  const displayName = properName(person.name);

  return (
    <Card
      className={`flex h-full flex-col gap-2 ${
        elite ? "border-amber-300 bg-gradient-to-br from-amber-50/40 via-white to-white" : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={
            person.avatarUrl
              ? thumbImage(person.avatarUrl, 384)
              : "/placeholder-logo.svg"
          }
          alt={person.name}
          className={`h-14 w-14 shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover object-top ${
            elite ? "ring-2 ring-amber-400" : ""
          }`}
          loading="lazy"
        />
        <div className="min-w-0 flex-1">
          <Link
            href={`/${person.username}`}
            className="block truncate font-bold text-slate-900 hover:text-indigo-600"
          >
            {displayName}
          </Link>
          {person.headline ? (
            <p className="line-clamp-2 text-sm text-slate-700">
              {person.headline}
            </p>
          ) : elite?.category ? (
            <p className="line-clamp-1 text-xs font-semibold text-slate-600">
              {elite.category}
            </p>
          ) : null}
          {person.location ? (
            <p className="mt-0.5 text-xs text-slate-500">📍 {person.location}</p>
          ) : null}
        </div>
      </div>

      {elite && eliteBadge ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={`/desi-elite/${elite.slug}`}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-sm hover:brightness-105 ${eliteBadge.ribbon}`}
          >
            {eliteBadge.label} · GoDesi Elite →
          </Link>
          {approvedBusiness ? (
            <Link
              href={`/business/${approvedBusiness.slug}`}
              className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              🏢 {approvedBusiness.name}
            </Link>
          ) : null}
        </div>
      ) : approvedBusiness ? (
        <div>
          <Link
            href={`/business/${approvedBusiness.slug}`}
            className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            🏢 {approvedBusiness.name}
          </Link>
        </div>
      ) : null}

      {booking ? (
        <p className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-900">
          🎤 {booking.services.slice(0, 2).join(" · ") || "Speaking / Performing"}
          {booking.fee ? ` — ${booking.fee}` : ""}
        </p>
      ) : null}

      {person.skills.length ? (
        <ul className="flex flex-wrap gap-1">
          {person.skills.slice(0, 5).map((skill) => (
            <li
              key={skill}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
            >
              {skill}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-1">
        {person.foundingNumber !== null ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
            🏅 Founding member
          </span>
        ) : null}
        {person.openToWork ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
            Open to work
          </span>
        ) : null}
        {connectionCount > 0 ? (
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
            🤝 {connectionCount}
          </span>
        ) : null}
        <Link
          href={`/${person.username}`}
          className="ml-auto text-xs font-bold text-indigo-600 hover:underline"
        >
          View profile →
        </Link>
      </div>

      {!elite ? (
        <Link
          href={`/desi-elite/apply?nominate=other&name=${encodeURIComponent(displayName)}${
            approvedBusiness
              ? `&business=${encodeURIComponent(approvedBusiness.name)}`
              : ""
          }`}
          className="text-[11px] font-semibold text-amber-700 hover:underline"
        >
          🏆 Nominate {displayName} for GoDesi Elite →
        </Link>
      ) : null}
    </Card>
  );
}
