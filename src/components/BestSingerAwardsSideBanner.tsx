import Link from "next/link";

export function BestSingerAwardsSideBanner() {
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-amber-400/80 bg-gradient-to-br from-slate-950 via-amber-950 to-slate-950 text-white shadow-md">
      <Link href="/farmaish/awards" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/banners/jhoomio-farmaish-awards-hero.jpg"
          alt="Jhoomio & GoDesi Farmaish — Best Singer Awards 2027"
          className="h-auto w-full object-cover transition hover:brightness-105"
          loading="lazy"
        />
      </Link>
      <div className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
          🏆 Best Singer Awards 2027
        </span>
        <span className="text-lg leading-none" aria-hidden>
          🎤
        </span>
      </div>

      <h3 className="mt-2.5 bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-lg font-black leading-snug text-transparent">
        Hey, are you a singer?
      </h3>

      <p className="mt-1.5 text-xs leading-relaxed text-amber-50/95">
        Do you know <strong>GoDesi.com</strong>? We will be conducting the{" "}
        <strong className="text-amber-300">Best Singer Awards 2027</strong>!
      </p>

      <p className="mt-1.5 text-[11px] leading-relaxed text-amber-100/80">
        Create your free <strong>Farmaish / Jhoomio</strong> QR code, collect
        live song requests, Stripe tips &amp; audience votes, and climb the 2027
        leaderboard.
      </p>

      <div className="mt-3 flex flex-col gap-1.5">
        <Link
          href="/farmaish/new"
          className="block rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-3 py-2 text-center text-xs font-black text-slate-950 shadow hover:brightness-105"
        >
          🎤 Join Free &amp; Get QR Code →
        </Link>
        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
          <Link
            href="/farmaish/awards"
            className="text-amber-300 hover:text-white hover:underline"
          >
            🏆 2027 Leaderboard
          </Link>
          <Link
            href="/blog/godesi-farmaish-jhoomio-best-singer-awards-2027"
            className="text-amber-100/80 hover:text-white hover:underline"
          >
            Read details →
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
