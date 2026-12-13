import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MemberPoster } from "@/components/poster/MemberPoster";
import { PosterSheet } from "@/components/poster/PosterSheet";
import { inches, memberPosterBusiness, memberPosterUrls, qrSvg } from "@/lib/poster";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member wall poster",
  robots: { index: false, follow: false },
};

export default async function MemberPosterPage({ params }: { params: { slug: string } }) {
  const business = await memberPosterBusiness(params.slug);
  if (!business) notFound();
  if (business.slug !== params.slug) redirect(`/poster/${business.slug}`);

  const urls = memberPosterUrls(business);
  const [visitQr, reviewQr] = await Promise.all([
    qrSvg(urls.visit),
    business.googleReviewUrl ? qrSvg(business.googleReviewUrl, "#202124") : null,
  ]);

  return (
    <PosterSheet
      title={`Wall poster · ${business.name}`}
      pngHref={`/api/poster/${business.slug}?download=1`}
      backHref={`/business/${business.slug}`}
      backLabel="Back to the business page"
      note={
        business.googleReviewUrl ? null : (
          <p className="mt-1 text-sm font-semibold text-amber-700">
            No Google review link on this card yet, so the poster shows one QR.
            Add it in the card editor to get the review QR.
          </p>
        )
      }
    >
      <MemberPoster
        u={inches}
        business={business}
        printedUrl={urls.printed}
        images={{
          godesiLogo: "/logo-godesi.png",
          qrLogo: "/qr-logo.png",
          businessLogo: business.logoUrl,
          visitQr,
          reviewQr,
        }}
      />
    </PosterSheet>
  );
}
