import { CopyButton } from "@/components/CopyButton";
import { AFFILIATE_DISCLOSURE, PARTNER_OFFERS } from "@/lib/earnIdeas";

export function EarnPartnerOffers() {
  return (
    <>
      <p className="mt-1 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <strong>Affiliate disclosure:</strong> {AFFILIATE_DISCLOSURE}
      </p>
      <ul className="mt-3 space-y-3">
        {PARTNER_OFFERS.map((offer) => (
          <li key={offer.name} className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-sm font-bold text-slate-800">
              {offer.icon} {offer.name}{" "}
              <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                Partner link
              </span>
            </p>
            <p className="mt-1 text-sm text-slate-600">{offer.blurb}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href={offer.href}
                target="_blank"
                rel="noopener noreferrer nofollow sponsored"
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white hover:bg-orange-600"
              >
                {offer.cta}
              </a>
              {offer.code ? (
                <>
                  <span className="text-sm text-slate-700">
                    Code: <strong className="font-mono">{offer.code}</strong>
                  </span>
                  <CopyButton value={offer.code} label="Copy code" />
                </>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              GoDesi&apos;s founder earns a referral bonus when you join with
              this link{offer.code ? " or code" : ""}. Rewards and rules are set
              by {offer.brand} and can change.
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
