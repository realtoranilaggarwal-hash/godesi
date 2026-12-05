import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberPoster } from "@/components/posters/MemberPoster";
import { PosterPage } from "@/components/posters/PosterPage";
import {
  CSS_PX_PER_INCH,
  memberPosterBusiness,
  memberPosterTargets,
  posterSize,
  printedHost,
  qrSvgDataUrl,
  welcomeLine,
} from "@/lib/posters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Member wall poster", robots: { index: false, follow: false } };

export default async function MemberPosterPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { size?: string };
}) {
  const business = await memberPosterBusiness(params.slug);
  if (!business) notFound();
  const size = posterSize(searchParams.size);
  const targets = memberPosterTargets(business);
  const [visitQr, reviewQr] = await Promise.all([
    qrSvgDataUrl(targets.visit),
    targets.review ? qrSvgDataUrl(targets.review) : null,
  ]);

  return (
    <PosterPage
      title={`Wall poster · ${business.name}`}
      size={size}
      pageHref={(option) => `/poster/${business.slug}?size=${option}`}
      pngHref={(option) => `/api/poster/member/${business.slug}?size=${option}&download=1`}
      backHref={`/business/${business.slug}`}
      backLabel="← Back to the business page"
    >
      <MemberPoster
        u={CSS_PX_PER_INCH}
        size={size}
        name={business.name}
        category={business.category}
        place={[business.city, business.state].filter(Boolean).join(", ")}
        welcome={welcomeLine(business)}
        profileUrl={`${printedHost()}/business/${business.slug}`}
        visitQr={visitQr}
        reviewQr={reviewQr}
        godesiLogo="/logo-godesi.png"
        qrBadge="/qr-logo.png"
        businessLogo={business.logoUrl}
      />
    </PosterPage>
  );
}
