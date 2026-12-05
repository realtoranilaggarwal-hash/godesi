const AMAZON_BUSINESS_CARD_URL = "https://link.amazon/B0eKiUEbY";

/** Hand-picked Amazon offer for business owners, pinned near the top of /deals. */
export function AmazonBusinessCardDeal() {
  return (
    <a
      href={AMAZON_BUSINESS_CARD_URL}
      target="_blank"
      rel="noopener noreferrer sponsored nofollow"
      className="flex flex-col gap-3 rounded-3xl border border-amber-300 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-700 p-4 text-white shadow-sm hover:brightness-110 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-amber-300">
          ⏳ Limited-time offer · for business owners
          <span className="font-normal text-slate-300">· Paid link</span>
        </span>
        <span className="mt-1 block text-lg font-black sm:text-xl">
          Get a $175 Amazon gift card with the Amazon business card
        </span>
        <span className="mt-1 block text-sm text-slate-200">
          No annual fee · 5% back · terms and approval set by the card issuer.
        </span>
      </span>
      <span className="shrink-0 self-start rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-900 sm:self-center">
        See the offer on Amazon →
      </span>
    </a>
  );
}

const NEW_YEAR_PARTY_URL = "https://link.amazon/B02ovYLP0";
const NEW_YEAR_PARTY_ENDS = Date.parse("2027-01-01T05:00:00Z");

/** New Year's party supplies on Amazon, shown on /deals until New Year's Day. */
export function NewYearPartyAmazonDeal() {
  if (Date.now() >= NEW_YEAR_PARTY_ENDS) return null;
  return (
    <a
      href={NEW_YEAR_PARTY_URL}
      target="_blank"
      rel="noopener noreferrer sponsored nofollow"
      className="flex flex-col gap-3 rounded-3xl border border-fuchsia-300 bg-gradient-to-r from-indigo-900 via-fuchsia-800 to-rose-600 p-4 text-white shadow-sm hover:brightness-110 sm:flex-row sm:items-center sm:justify-between"
    >
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-amber-300">
          🎉 New Year&apos;s Eve
          <span className="font-normal text-slate-200">· Paid link</span>
        </span>
        <span className="mt-1 block text-lg font-black sm:text-xl">
          New Year party supplies on Amazon
        </span>
        <span className="mt-1 block text-sm text-slate-100">
          Decorations, balloons, 2027 banners, party hats and noisemakers.
        </span>
      </span>
      <span className="shrink-0 self-start rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-900 sm:self-center">
        Shop party supplies →
      </span>
    </a>
  );
}
