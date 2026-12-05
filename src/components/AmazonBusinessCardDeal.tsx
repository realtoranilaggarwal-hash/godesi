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
