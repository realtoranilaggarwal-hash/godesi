const TRUSTINDEX_URL =
  "https://www.trustindex.io/ti-redirect.php?a=anilaggarw&c=godesi";
const DESKTOP_IMG =
  "https://cdn.trustindex.io/assets/img/ti-affiliate-banner-image-desktop.png";
const MOBILE_IMG =
  "https://cdn.trustindex.io/assets/img/ti-affiliate-banner-image-mobile.png";

/**
 * Trustindex Google Reviews partner tool banner for business owners.
 * - `sidebar`: compact vertical card for the 260px business page side rail.
 * - `wide`: horizontal card for post-creation BusinessNextSteps on /dashboard.
 */
export function TrustindexBanner({
  variant = "wide",
}: {
  variant?: "sidebar" | "wide";
}) {
  if (variant === "sidebar") {
    return (
      <div className="overflow-hidden rounded-xl bg-[#253061] p-4 text-white shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          Business Owner Tool · Google Reviews
        </p>
        <p className="mt-1.5 text-base font-bold leading-snug text-white">
          Skyrocket Your Sales with Google Reviews
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={MOBILE_IMG}
          alt="Trustindex Google Reviews widget preview"
          loading="lazy"
          className="mt-3 block h-auto w-full rounded shadow"
        />
        <p className="mt-3 text-xs leading-relaxed text-white/90">
          Link your Google page now to collect and display Google reviews in a
          professional way. Increase SEO, trust and sales using Google reviews.
        </p>
        <a
          href={TRUSTINDEX_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="mt-3 block w-full rounded bg-[#1A976A] px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#157d57]"
        >
          Create a free account
        </a>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-[#253061] p-5 text-white shadow-sm sm:p-6">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="hidden w-[180px] shrink-0 sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DESKTOP_IMG}
            alt="Trustindex Google Reviews widget preview"
            loading="lazy"
            className="block h-auto w-full rounded shadow"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Link your Google page now
          </p>
          <p className="mt-1 text-xl font-bold leading-snug text-white">
            Skyrocket Your Sales with Google Reviews
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MOBILE_IMG}
            alt="Trustindex Google Reviews widget preview"
            loading="lazy"
            className="mt-3 block h-auto w-full rounded shadow sm:hidden"
          />
          <p className="mt-2.5 text-sm leading-relaxed text-white/90">
            Now that your GoDesi business profile is live, link it with your
            Google page to collect and display Google reviews in a professional
            way. Increase SEO, trust and sales using Google reviews.
          </p>
          <div className="mt-4">
            <a
              href={TRUSTINDEX_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-block w-full rounded bg-[#1A976A] px-6 py-2.5 text-center text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#157d57] sm:w-auto"
            >
              Create a free account
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
