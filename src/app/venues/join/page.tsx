import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canEditVenue } from "@/lib/venues";
import { Card } from "@/components/ui";
import { VideoEmbed } from "@/components/VideoEmbed";
import {
  VenueJoinWizard,
  type VenueDraftSeed,
} from "@/components/forms/VenueJoinWizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "List Your Venue on GoDesi | National Venue Network",
  description:
    "Join the GoDesi National Venue Marketplace. Showcase your banquet halls, wedding venues, and event spaces across all 50 states and receive direct customer inquiries with zero booking commission.",
  alternates: { canonical: "/venues/join" },
};

export default async function VenueJoinPage({
  searchParams,
}: {
  searchParams: { draft?: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    const next = searchParams.draft
      ? `/venues/join?draft=${encodeURIComponent(searchParams.draft)}`
      : "/venues/join";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  let initial: VenueDraftSeed | undefined;
  if (searchParams.draft) {
    const draft = await db.venue.findUnique({
      where: { id: searchParams.draft },
      include: {
        photos: { orderBy: { sortOrder: "asc" }, select: { url: true } },
        hallRecords: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
      },
    });
    if (draft && canEditVenue(user, draft)) {
      initial = {
        id: draft.id,
        name: draft.name,
        legalName: draft.legalName ?? "",
        description: draft.description ?? "",
        address: draft.address ?? "",
        city: draft.city,
        state: draft.state ?? "",
        zipCode: draft.zipCode ?? "",
        contactPerson: draft.contactPerson ?? "",
        bookingEmail: draft.bookingEmail ?? "",
        bookingPhone: draft.bookingPhone ?? "",
        website: draft.website ?? "",
        businessHours: draft.businessHours ?? "",
        yearsInOperation: draft.yearsInOperation,
        indoorOutdoor: draft.indoorOutdoor ?? "INDOOR",
        totalSqFt: draft.totalSqFt,
        maxCapacity: draft.maxCapacity,
        seatedCapacity: draft.seatedCapacity,
        theaterCapacity: draft.theaterCapacity,
        standingCapacity: draft.standingCapacity,
        categories: draft.categories,
        eventTypes: draft.eventTypes,
        facilities: draft.facilities,
        cateringOptions: draft.cateringOptions,
        coverPhotoUrl: draft.coverPhotoUrl ?? "",
        galleryUrls: draft.photos.map((p) => p.url),
        videoUrls: draft.videoUrls,
        virtualTourUrl: draft.virtualTourUrl ?? "",
        floorPlanUrls: draft.floorPlanUrls,
        brochureUrls: draft.brochureUrls,
        mediaAuthorized: draft.mediaAuthorized,
        halls: draft.hallRecords.map((h) => ({
          name: h.name,
          description: h.description ?? "",
          minCapacity: h.minCapacity?.toString() ?? "",
          maxCapacity: h.maxCapacity?.toString() ?? "",
          sqFt: h.sqFt?.toString() ?? "",
          foodArrangements: h.foodArrangements ?? "",
          pricingNotes: h.pricingNotes ?? "",
        })),
      };
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <Link href="/venues" className="text-violet-700 hover:underline">
          ← Back to Venue Directory
        </Link>
        <Link
          href="/venues/dashboard"
          className="text-violet-700 hover:underline"
        >
          Manage My Venues (Owner Portal) →
        </Link>
      </div>

      <section className="rounded-3xl border border-amber-400/50 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
          🏛️ GoDesi Venue Partner Onboarding
        </p>
        <h1 className="mt-1.5 text-2xl font-black sm:text-3xl">
          {initial
            ? `Continue Draft: ${initial.name}`
            : "List Your Venue on GoDesi"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Add your venue profile, showcase multiple halls under one roof, upload
          authorized photos &amp; floor plans, and receive direct customer quote
          inquiries. Save as a draft anytime or submit for approval.
        </p>
      </section>

      <Card className="grid items-center gap-4 md:grid-cols-[1fr_360px]">
        <div className="space-y-1.5">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-violet-700">
            🎬 30-Second Overview
          </p>
          <h2 className="text-base font-black text-slate-900">
            See How GoDesi Venues Works
          </h2>
          <p className="text-xs text-slate-600">
            GoDesi is a marketing and lead-generation platform — not a booking
            agent. Showcase multiple halls under one roof and receive customer
            inquiries directly with zero commission.
          </p>
        </div>
        <VideoEmbed
          url="https://youtube.com/shorts/vllyvILeAKs"
          title="Find Your Perfect Event Venue with GoDesi.com"
        />
      </Card>

      <Card>
        <VenueJoinWizard initial={initial} />
      </Card>
    </div>
  );
}
