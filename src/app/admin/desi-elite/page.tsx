import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isStaff } from "@/lib/auth";
import { Card, inputClass } from "@/components/ui";
import { PlaylistUrlInput } from "@/components/PlaylistUrlInput";
import { deleteEliteAction, updateEliteAction } from "@/app/actions/elite";
import { reviewEliteClaimAction } from "@/app/actions/eliteClaims";
import {
  ELITE_BADGES,
  ELITE_STATUS_LABELS,
  ELITE_TALENTS,
} from "@/lib/elite";
import { readStoryAnswers, storyProgress } from "@/lib/storySheet";
import { DEFAULT_EVENT_ZONE, wallClockIn } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "GoDesi Elite desk",
  robots: { index: false },
};

const STATUSES = Object.keys(
  ELITE_STATUS_LABELS,
) as (keyof typeof ELITE_STATUS_LABELS)[];
const BADGES = Object.keys(ELITE_BADGES) as (keyof typeof ELITE_BADGES)[];

function sheetLabel(storySheet: unknown) {
  const progress = storyProgress(readStoryAnswers(storySheet));
  return `${progress.done}/${progress.total}`;
}

export default async function EliteAdminPage({
  searchParams,
}: {
  searchParams: { status?: string; entry?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/admin/desi-elite")}`);
  if (!isStaff(user)) notFound();

  const [entries, claims] = await Promise.all([
    db.eliteEntry.findMany({
      where: searchParams.status
        ? { status: searchParams.status as (typeof STATUSES)[number] }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { email: true, name: true } } },
      take: 200,
    }),
    db.eliteClaim.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: {
        entry: { select: { id: true, slug: true, fullName: true } },
        user: { select: { name: true, email: true, username: true } },
      },
      take: 50,
    }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">🏆 GoDesi Elite desk</h1>
        <Link
          href="/desi-elite"
          className="text-sm font-semibold text-indigo-600"
        >
          View directory →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/desi-elite"
          className={`rounded-full px-3 py-1 font-semibold ${
            searchParams.status
              ? "bg-slate-100 text-slate-700"
              : "bg-slate-900 text-white"
          }`}
        >
          All ({entries.length})
        </Link>
        {STATUSES.map((status) => (
          <Link
            key={status}
            href={`/admin/desi-elite?status=${status}`}
            className={`rounded-full px-3 py-1 font-semibold ${
              searchParams.status === status
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {status.replace(/_/g, " ").toLowerCase()}
          </Link>
        ))}
      </div>

      {claims.length ? (
        <Card className="border-amber-300 bg-amber-50">
          <h2 className="text-base font-black text-amber-900">
            People claiming a compiled profile ({claims.length})
          </h2>
          <p className="mt-1 text-xs text-amber-800">
            Verify who they are before approving: approving hands them the page
            and the right to edit it.
          </p>
          <ul className="mt-3 divide-y divide-amber-200 text-sm">
            {claims.map((claim) => (
              <li key={claim.id} className="space-y-1 py-3">
                <p className="font-bold text-slate-900">
                  <Link
                    href={`/desi-elite/${claim.entry.slug}`}
                    className="text-indigo-700 hover:underline"
                  >
                    {claim.entry.fullName}
                  </Link>{" "}
                  ← {claim.user.name}
                </p>
                <p className="text-xs text-slate-600">
                  {claim.user.email}
                  {claim.email ? ` · ${claim.email}` : ""}
                  {claim.phone ? ` · ${claim.phone}` : ""}
                </p>
                <p className="whitespace-pre-line text-sm text-slate-700">
                  {claim.message}
                </p>
                <form
                  action={reviewEliteClaimAction}
                  className="flex gap-2 pt-1"
                >
                  <input type="hidden" name="id" value={claim.id} />
                  <button
                    name="decision"
                    value="approve"
                    className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                  >
                    Approve
                  </button>
                  <button
                    name="decision"
                    value="reject"
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700"
                  >
                    Reject
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {!entries.length ? (
        <Card>
          <p className="text-sm text-slate-600">No applications here yet.</p>
        </Card>
      ) : null}

      {entries.map((entry) => (
        <Card
          key={entry.id}
          className={
            searchParams.entry === entry.id ? "ring-2 ring-indigo-400" : ""
          }
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900">
                {entry.fullName}
                {entry.businessName ? ` · ${entry.businessName}` : ""}
              </p>
              <p className="text-xs text-slate-500">
                {entry.category} · {entry.city}
                {entry.country ? `, ${entry.country}` : ""} ·{" "}
                {entry.nominationType === "OTHER"
                  ? "nominated by a member"
                  : "self-applied"}{" "}
                · {entry.createdAt.toISOString().slice(0, 10)}
              </p>
              <p className="text-xs text-slate-500">
                Account: {entry.user?.email ?? "—"} · Interview:{" "}
                {entry.interviewTypes.join(", ") || "not stated"} · Contact:{" "}
                {entry.contactPhone ?? "—"} {entry.contactEmail ?? ""}
              </p>
              {entry.availableForEvents || entry.talents.length ? (
                <p className="text-xs text-emerald-700">
                  {entry.availableForEvents ? "🎤 Available for events" : ""}
                  {entry.availableForEvents && entry.talents.length ? " · " : ""}
                  {entry.talents.join(", ")}
                </p>
              ) : null}
              {entry.nomineeContact ? (
                <p className="text-xs text-slate-500">
                  Nominee contact: {entry.nomineeContact}
                </p>
              ) : null}
              <p className="mt-1 text-xs">
                <Link
                  href={`/admin/desi-elite/${entry.id}/briefing`}
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  Interviewer briefing →
                </Link>{" "}
                <span className="text-slate-500">
                  · story sheet {sheetLabel(entry.storySheet)}
                  {entry.interviewAt
                    ? ` · booked ${entry.interviewAt.toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: DEFAULT_EVENT_ZONE,
                      })} ET`
                    : " · not booked"}
                </span>
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold text-slate-700">
                {ELITE_STATUS_LABELS[entry.status]}
              </p>
              <p className="text-slate-500">
                {ELITE_BADGES[entry.badge].label}
              </p>
              <p className="text-slate-500">
                Paid ${(entry.paidCents / 100).toLocaleString()}
                {entry.interviewPaid ? " · interview" : ""}
                {entry.videoPackage === "PRO" ? " · 3-min film" : ""}
              </p>
              {entry.status === "PUBLISHED" ? (
                <Link
                  href={`/desi-elite/${entry.slug}`}
                  className="font-semibold text-indigo-600"
                >
                  View profile →
                </Link>
              ) : null}
            </div>
          </div>

          <details className="mt-2">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              Bio, achievements & proof
            </summary>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
              {entry.shortBio}
            </p>
            {entry.achievements ? (
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                {entry.achievements}
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-indigo-600">
              {[entry.websiteUrl, ...entry.socialLinks, ...entry.proofUrls]
                .filter((url): url is string => Boolean(url))
                .map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    {url.slice(0, 44)}
                  </a>
                ))}
            </div>
          </details>

          <form
            action={updateEliteAction}
            className="mt-3 grid gap-2 sm:grid-cols-6"
          >
            <input type="hidden" name="id" value={entry.id} />
            <select
              name="status"
              defaultValue={entry.status}
              className={inputClass}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace(/_/g, " ").toLowerCase()}
                </option>
              ))}
            </select>
            <select
              name="badge"
              defaultValue={entry.badge}
              className={inputClass}
            >
              {BADGES.map((badge) => (
                <option key={badge} value={badge}>
                  {ELITE_BADGES[badge].label}
                </option>
              ))}
            </select>
            <input
              name="assignedTo"
              defaultValue={entry.assignedTo ?? ""}
              placeholder="Assigned to"
              className={inputClass}
            />
            <input
              name="interviewUrl"
              defaultValue={entry.interviewUrl ?? ""}
              placeholder="Interview link"
              className={inputClass}
            />
            <input
              name="videoUrl"
              defaultValue={entry.videoUrl ?? ""}
              placeholder="Video (YouTube/Vimeo)"
              className={inputClass}
            />
            <PlaylistUrlInput
              defaultValue={entry.playlistUrl ?? ""}
              className={inputClass}
            />
            <input
              name="interviewDate"
              type="date"
              title="Interview date (US Eastern)"
              defaultValue={
                entry.interviewAt
                  ? wallClockIn(entry.interviewAt, DEFAULT_EVENT_ZONE).date
                  : ""
              }
              className={inputClass}
            />
            <input
              name="interviewTime"
              type="time"
              title="Interview time (US Eastern)"
              defaultValue={
                entry.interviewAt
                  ? wallClockIn(entry.interviewAt, DEFAULT_EVENT_ZONE).time
                  : ""
              }
              className={inputClass}
            />
            <input
              name="interviewPlace"
              defaultValue={entry.interviewPlace ?? ""}
              placeholder="Where: Iselin studio / Zoom link"
              className={`${inputClass} sm:col-span-3`}
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white"
            >
              Save
            </button>
            <textarea
              name="awards"
              defaultValue={entry.awards.join("\n")}
              placeholder="Awards, one per line"
              rows={2}
              className={`${inputClass} sm:col-span-2`}
            />
            <input
              name="awardTitle"
              defaultValue={entry.awardTitle ?? ""}
              placeholder="Ceremony award title"
              className={`${inputClass} sm:col-span-2`}
            />
            <input
              name="awardYear"
              type="number"
              defaultValue={entry.awardYear ?? ""}
              placeholder="Award year"
              className={inputClass}
            />
            <select
              name="videoPackage"
              defaultValue={entry.videoPackage}
              className={inputClass}
            >
              <option value="NONE">No video package</option>
              <option value="BASIC">Basic 30–60s</option>
              <option value="PRO">3-minute film</option>
            </select>
            <input
              name="adminNote"
              defaultValue={entry.adminNote ?? ""}
              placeholder="Internal note"
              className={`${inputClass} sm:col-span-6`}
            />
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Talent &amp; availability
                </span>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                  <input
                    type="checkbox"
                    name="availableForEvents"
                    defaultChecked={entry.availableForEvents}
                  />
                  Available for events (suggest to organizers)
                </label>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {ELITE_TALENTS.map((talent) => (
                  <label
                    key={talent}
                    className="flex items-center gap-1.5 text-xs text-slate-700"
                  >
                    <input
                      type="checkbox"
                      name="talents"
                      value={talent}
                      defaultChecked={entry.talents.includes(talent)}
                    />
                    {talent}
                  </label>
                ))}
              </div>
              <textarea
                name="talentNote"
                rows={2}
                maxLength={300}
                defaultValue={entry.talentNote ?? ""}
                placeholder="What do they speak/perform about? (max 300 chars)"
                className={inputClass}
              />
            </div>
          </form>

          <form action={deleteEliteAction} className="mt-2">
            <input type="hidden" name="id" value={entry.id} />
            <button
              type="submit"
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Delete entry
            </button>
          </form>
        </Card>
      ))}
    </div>
  );
}
