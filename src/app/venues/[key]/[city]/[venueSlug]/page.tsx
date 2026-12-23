import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canEditVenue, findVenueBySeoSlug } from "@/lib/venues";
import { findUsState, venueSeoPath } from "@/lib/venueMarketplace";
import { VenueProfileView } from "@/components/VenueProfileView";
import { metaDescription, pageTitle } from "@/lib/seo";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { key: string; city: string; venueSlug: string };
}): Promise<Metadata> {
  const venue = await findVenueBySeoSlug(
    params.key,
    params.city,
    params.venueSlug,
  );
  if (!venue || venue.status !== "ACTIVE") return { title: "Venue not found | GoDesi" };
  const stateInfo = findUsState(venue.stateSlug || venue.state);
  const stateCode = stateInfo?.code ?? venue.state ?? "";
  const canonical = `${siteUrl()}${venueSeoPath(venue)}`;
  const ogImage = venue.coverPhotoUrl
    ? venue.coverPhotoUrl.startsWith("http")
      ? venue.coverPhotoUrl
      : `${siteUrl()}${venue.coverPhotoUrl}`
    : `${siteUrl()}/venues/${venue.slug ?? venue.id}/banner?v=${venue.updatedAt.getTime()}`;

  return {
    title: pageTitle(
      `${venue.name} ${venue.city}${stateCode ? ` ${stateCode}` : ""} | Wedding & Event Venue | GoDesi`,
    ),
    description: metaDescription(
      venue.description ??
        `Explore ${venue.name} in ${venue.city}${stateCode ? `, ${stateCode}` : ""} — event halls, guest capacity, catering options, photos, and direct quote inquiries on GoDesi.`,
      `${venue.name} in ${venue.city} on GoDesi Venue Network.`,
    ),
    alternates: { canonical },
    openGraph: {
      images: [{ url: ogImage, width: 1200, height: 630, alt: venue.name }],
    },
    twitter: {
      card: "summary_large_image",
      images: [ogImage],
    },
  };
}

export default async function VenueSeoProfilePage({
  params,
  searchParams,
}: {
  params: { key: string; city: string; venueSlug: string };
  searchParams: { hall?: string };
}) {
  const [venue, user] = await Promise.all([
    findVenueBySeoSlug(params.key, params.city, params.venueSlug),
    getCurrentUser(),
  ]);
  if (!venue) notFound();
  if (venue.status !== "ACTIVE" && !canEditVenue(user, venue)) notFound();

  return <VenueProfileView venue={venue} selectedHall={searchParams.hall} />;
}
