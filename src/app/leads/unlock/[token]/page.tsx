import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card } from "@/components/ui";
import { LeadUnlockCheckoutForm } from "@/components/forms/LeadUnlockCheckoutForm";
import {
  claimPackageSummary,
  maskEmail,
  maskName,
  maskPhone,
} from "@/lib/leadMonetization";
import { venueSeoPath } from "@/lib/venueMarketplace";

export const dynamic = "force-dynamic";

export default async function LeadUnlockPage({
  params,
  searchParams,
}: {
  params: { token: string };
  searchParams: { paid?: string };
}) {
  const token = params.token;

  const [venueLead, businessLead] = await Promise.all([
    db.venueBooking.findUnique({
      where: { unlockToken: token },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            slug: true,
            stateSlug: true,
            citySlug: true,
            ownerId: true,
          },
        },
      },
    }),
    db.cardLead.findUnique({
      where: { unlockToken: token },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            slug: true,
            ownerId: true,
          },
        },
      },
    }),
  ]);

  if (!venueLead && !businessLead) notFound();

  const isVenue = Boolean(venueLead);
  const unlocked = Boolean(venueLead?.unlockedAt || businessLead?.unlockedAt);
  const priceUsd = venueLead ? venueLead.unlockPriceUsd : businessLead!.unlockPriceUsd;
  const listingName = venueLead ? venueLead.venue.name : businessLead!.business.name;
  const listingLocation = venueLead
    ? [venueLead.venue.city, venueLead.venue.state].filter(Boolean).join(", ")
    : [businessLead!.business.city, businessLead!.business.state].filter(Boolean).join(", ");
  const claimHref = venueLead
    ? `${venueSeoPath(venueLead.venue)}#claim`
    : `/business/${businessLead!.business.slug}#claim`;
  const pkg = claimPackageSummary();

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-900 p-6 text-white shadow-xl sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
          GoDesi Customer Lead · {isVenue ? "Venue Inquiry" : "Business Inquiry"}
        </p>
        <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
          {unlocked ? "Lead Unlocked" : "New Customer Inquiry"} for {listingName}
        </h1>
        <p className="mt-1 text-sm text-indigo-100">{listingLocation}</p>
      </div>

      {searchParams.paid === "1" && !unlocked ? (
        <Card className="border-amber-300 bg-amber-50 text-sm text-amber-950">
          Payment received! Finalizing your unlock…{" "}
          <Link href={`/leads/unlock/${token}`} className="font-bold underline">
            Refresh this page →
          </Link>
        </Card>
      ) : null}

      {unlocked ? (
        <Card className="space-y-4 border-2 border-emerald-400 bg-emerald-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-emerald-950">
              Full Customer Contact Details
            </h2>
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
              Unlocked
            </span>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Customer Name
              </dt>
              <dd className="mt-1 font-bold text-slate-900">
                {venueLead ? venueLead.name : businessLead!.name}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Phone / WhatsApp
              </dt>
              <dd className="mt-1 font-bold text-indigo-700">
                {(venueLead ? venueLead.phone : businessLead!.phone) ? (
                  <a
                    href={`tel:${venueLead ? venueLead.phone : businessLead!.phone}`}
                    className="hover:underline"
                  >
                    {venueLead ? venueLead.phone : businessLead!.phone}
                  </a>
                ) : (
                  "Not provided"
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Email
              </dt>
              <dd className="mt-1 font-bold text-indigo-700">
                {(venueLead ? venueLead.email : businessLead!.email) ? (
                  <a
                    href={`mailto:${venueLead ? venueLead.email : businessLead!.email}`}
                    className="hover:underline"
                  >
                    {venueLead ? venueLead.email : businessLead!.email}
                  </a>
                ) : (
                  "Not provided"
                )}
              </dd>
            </div>
            {venueLead ? (
              <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
                <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Event Details
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {venueLead.eventDate.toISOString().slice(0, 10)}
                  {venueLead.eventType ? ` · ${venueLead.eventType}` : ""}
                  {venueLead.guestCount ? ` · ${venueLead.guestCount} guests` : ""}
                  {venueLead.hall ? ` · ${venueLead.hall}` : ""}
                </dd>
              </div>
            ) : null}
          </dl>

          {(venueLead?.notes || businessLead?.note) ? (
            <div className="rounded-xl bg-white p-4 text-sm text-slate-700 ring-1 ring-emerald-200">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Customer Message
              </p>
              <p className="mt-1 whitespace-pre-wrap">
                {venueLead ? venueLead.notes : businessLead!.note}
              </p>
            </div>
          ) : null}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <strong>Want all future leads sent directly to you with $0 per-lead fees?</strong>{" "}
            <Link href={claimHref} className="font-bold text-indigo-700 underline">
              Claim {listingName} with our GoDesi Marketing Package (${pkg.priceUsd}) →
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Option 1: Pay-per-lead unlock */}
          <Card className="space-y-4 border-2 border-indigo-200">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
                Option 1 · Single Lead
              </span>
              <span className="text-2xl font-black text-slate-900">${priceUsd}</span>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <p className="font-bold text-slate-900">Lead Preview (Contact Locked)</p>
              <p>
                <strong>Customer:</strong>{" "}
                {maskName(venueLead ? venueLead.name : businessLead!.name)}
              </p>
              <p>
                <strong>Phone:</strong>{" "}
                {maskPhone(venueLead ? venueLead.phone : businessLead!.phone)}
              </p>
              <p>
                <strong>Email:</strong>{" "}
                {maskEmail(venueLead ? venueLead.email : businessLead!.email)}
              </p>
              {venueLead ? (
                <>
                  <p>
                    <strong>Event Date:</strong>{" "}
                    {venueLead.eventDate.toISOString().slice(0, 10)}
                  </p>
                  {venueLead.eventType ? (
                    <p>
                      <strong>Event Type:</strong> {venueLead.eventType}
                    </p>
                  ) : null}
                  {venueLead.guestCount ? (
                    <p>
                      <strong>Guests:</strong> {venueLead.guestCount}
                    </p>
                  ) : null}
                  {venueLead.hall ? (
                    <p>
                      <strong>Hall:</strong> {venueLead.hall}
                    </p>
                  ) : null}
                </>
              ) : null}
              {(venueLead?.notes || businessLead?.note) ? (
                <p>
                  <strong>Note preview:</strong>{" "}
                  {(venueLead ? venueLead.notes : businessLead!.note)!.slice(0, 100)}
                  {((venueLead ? venueLead.notes : businessLead!.note)!.length > 100) ? "…" : ""}
                </p>
              ) : null}
            </div>

            <LeadUnlockCheckoutForm token={token} priceUsd={priceUsd} />
          </Card>

          {/* Option 2: Claim + GoDesi Marketing Package */}
          <Card className="flex flex-col justify-between space-y-4 border-2 border-amber-400 bg-gradient-to-b from-amber-50/70 to-white">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white">
                  Option 2 · Best Value
                </span>
                <span className="text-2xl font-black text-slate-900">
                  ${pkg.priceUsd}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Claim {listingName} + GoDesi Marketing Package
              </h2>
              <p className="text-xs leading-relaxed text-slate-700">
                Instead of paying ${priceUsd} per lead, claim your listing with our
                GoDesi Marketing Package and receive <strong>every future customer lead directly at $0/lead</strong>:
              </p>
              <ul className="space-y-1.5 text-xs text-slate-800">
                <li>✓ Full ownership &amp; verified badge on GoDesi.com</li>
                <li>✓ Direct phone, WhatsApp &amp; website links unlocked on your page</li>
                <li>✓ Featured placement + 12-month side banner + AI SEO website</li>
                <li>✓ Unlimited direct customer inquiries for 12 months ($0 per-lead fee)</li>
              </ul>
            </div>

            <div className="space-y-2 pt-2">
              <Link
                href={claimHref}
                className="block w-full rounded-xl bg-amber-500 px-4 py-3 text-center text-sm font-black text-white shadow-sm transition hover:bg-amber-600"
              >
                Claim {listingName} &amp; Upgrade (${pkg.priceUsd}) →
              </Link>
              <Link
                href="/advertise/proposal"
                className="block text-center text-xs font-semibold text-indigo-700 hover:underline"
              >
                See full GoDesi Marketing Package details →
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
