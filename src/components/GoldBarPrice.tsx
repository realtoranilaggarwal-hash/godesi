import { formatGoldPrice, goldRateLabel } from "@/lib/goldPrice";

/** A jeweler's daily gold price drawn as a 1 oz gold bar. */
export function GoldBarPrice({
  cents,
  updatedAt,
  size = "md",
}: {
  /** Null until the shop types today's price. */
  cents: number | null;
  updatedAt: Date | null;
  size?: "md" | "lg";
}) {
  const big = size === "lg";
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`relative flex flex-col items-center justify-center rounded-md border-2 border-amber-700/60 bg-gradient-to-br from-yellow-100 via-amber-300 to-amber-600 text-amber-950 shadow-md ${
          big ? "px-8 py-5" : "px-5 py-3"
        }`}
        style={{ clipPath: "polygon(6% 0, 94% 0, 100% 100%, 0 100%)" }}
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-900/80">
          1 oz · Fine Gold
        </span>
        <span
          className={`font-serif font-black tabular-nums ${
            cents === null ? (big ? "text-2xl" : "text-lg") : big ? "text-4xl" : "text-2xl"
          }`}
        >
          {cents === null ? "Call for today's rate" : formatGoldPrice(cents)}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-amber-900/80">
          999.9
        </span>
      </div>
      <p className="text-center text-xs text-slate-600">
        {cents === null ? "Updated every morning" : goldRateLabel(updatedAt)} · subject to change daily
      </p>
    </div>
  );
}
