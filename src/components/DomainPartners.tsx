import { DOMAIN_PARTNERS } from "@/lib/domainPartners";

/** Points domain sellers to the big domain marketplaces as well as Godesi. */
export function DomainPartners() {
  return (
    <aside className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm">
      <p className="font-semibold text-slate-800">
        🌐 Selling a domain? Reach more buyers on a domain marketplace too
      </p>
      <ul className="mt-2 space-y-2">
        {DOMAIN_PARTNERS.map((partner) => (
          <li
            key={partner.name}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="min-w-0 flex-1 text-slate-600">
              <span className="font-semibold text-slate-800">
                {partner.name}
              </span>{" "}
              — {partner.pitch}
            </span>
            <a
              href={partner.href}
              target="_blank"
              rel="noopener noreferrer sponsored nofollow"
              className="rounded-full bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-700"
            >
              Sell on {partner.name} →
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">
        Partner links. GoDesi may earn a referral fee, at no cost to you.
      </p>
    </aside>
  );
}
