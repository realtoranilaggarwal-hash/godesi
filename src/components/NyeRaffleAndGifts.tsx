/* eslint-disable @next/next/no-img-element */

const WATCHES = [
  {
    src: "/images/nye-gifts/watch-1.jpg",
    alt: "Gold crystal chronograph raffle watch #1 from Realtor Anil Aggarwal",
  },
  {
    src: "/images/nye-gifts/watch-2.jpg",
    alt: "Gold Roman numeral crystal raffle watch #2 from Realtor Anil Aggarwal",
  },
  {
    src: "/images/nye-gifts/watch-3.jpg",
    alt: "Gold pavé crystal raffle watch #3 from Realtor Anil Aggarwal",
  },
];

export function NyeRaffleAndGifts() {
  return (
    <section
      id="raffle-and-gifts"
      className="scroll-mt-44 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-rose-50/80 p-4 shadow-sm sm:p-6"
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
        NYE 2027 · Live Ballroom Giveaways
      </p>
      <h2 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
        Raffle Prizes &amp; Luxury Gift Hampers
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Ring in 2027 with exciting live raffle draws and luxury gift hampers generously sponsored for our guests!
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800">
              3 Raffle Prizes
            </span>
            <span className="text-xs font-semibold text-slate-600">
              From{" "}
              <a
                href="https://anilsellsnj.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 underline hover:text-amber-900"
              >
                Realtor Anil Aggarwal
              </a>
            </span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            3 Luxury Gold Watches — Live Raffle Draw
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Three lucky NYE 2027 guests will win these sparkling gold-tone crystal watches in our live raffle, courtesy
            of <strong>Realtor Anil Aggarwal</strong> (anilsellsnj.com).
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {WATCHES.map((w) => (
              <div key={w.src} className="overflow-hidden rounded-lg border border-amber-200 bg-white p-1">
                <img
                  src={w.src}
                  alt={w.alt}
                  loading="lazy"
                  className="mx-auto aspect-[3/4] w-full rounded object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50/70 to-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rose-800">
              5 Red Gift Hampers
            </span>
            <span className="text-xs font-semibold text-slate-600">
              From{" "}
              <a
                href="/business/meridian-oil-and-gas-mckinney"
                className="text-rose-700 underline hover:text-rose-900"
              >
                Meridian Oil &amp; Gas
              </a>
            </span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            5 Red Luxury Spa &amp; Home Gift Hampers
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            <strong>Meridian Oil &amp; Gas</strong> (Official Platinum Sponsor) is gifting{" "}
            <strong>5 festive red 23-piece luxury gift hampers</strong> featuring a plush red throw blanket, rose &amp;
            cherry blossom bath &amp; skincare collection, silk sleep mask, and keepsake red ribbon gift box.
          </p>
          <div className="mt-3 overflow-hidden rounded-lg border border-rose-200 bg-white p-1.5">
            <img
              src="/images/nye-gifts/meridian-red-hamper.jpg"
              alt="Red 23-piece luxury gift hamper sponsored by Meridian Oil & Gas"
              loading="lazy"
              className="mx-auto max-h-52 w-full rounded object-contain"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
          More Sponsor Gifts — Coming Soon
        </p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-amber-200 bg-white p-3">
            <p className="text-sm font-bold text-slate-900">
              ✨{" "}
              <a href="/business/suhag-jewelers-iselin" className="hover:text-amber-700 hover:underline">
                Suhag Jewelers
              </a>{" "}
              <span className="text-[11px] font-semibold text-amber-700">(Official Gold Sponsor)</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Special festive gifts from Oak Tree Road&apos;s Suhag Jewelers — <em>to be confirmed soon!</em>
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-white p-3">
            <p className="text-sm font-bold text-slate-900">
              ✨{" "}
              <a href="/business/ahuja-brands-edison" className="hover:text-amber-700 hover:underline">
                Ahuja Perfumes (Ahuja Brands)
              </a>{" "}
              <span className="text-[11px] font-semibold text-amber-700">(Official Gold Sponsor)</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Luxury fragrance gifts from Ahuja Perfumes — <em>to be confirmed soon!</em>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
