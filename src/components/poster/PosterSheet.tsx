import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";

/**
 * Screen: a scaled-down preview with print and PNG buttons. Print: only the
 * poster, at full 27.56 × 39.37 in on one page.
 */
export function PosterSheet({
  title,
  pngHref,
  backHref,
  backLabel,
  note,
  children,
}: {
  title: string;
  pngHref: string;
  backHref: string;
  backLabel: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <style>{`
        @page { size: 27.56in 39.37in; margin: 0; }
        .gd-poster-zoom { zoom: 0.12; width: max-content; margin: 0 auto; box-shadow: 0 1in 3in rgba(15,23,42,.25); }
        @media (min-width: 640px) { .gd-poster-zoom { zoom: 0.2; } }
        @media (min-width: 1024px) { .gd-poster-zoom { zoom: 0.28; } }
        .gd-poster { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; width: 27.56in !important; height: 39.37in !important; min-height: 0 !important; overflow: hidden !important; }
          body *:not(:has(.gd-poster)):not(.gd-poster):not(.gd-poster *) { display: none !important; }
          body *:has(.gd-poster) {
            display: block !important; margin: 0 !important; padding: 0 !important; gap: 0 !important;
            max-width: none !important; border: 0 !important; box-shadow: none !important;
          }
          .gd-poster-zoom { zoom: 1 !important; box-shadow: none !important; }
          .gd-poster { break-after: avoid; break-inside: avoid; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="min-w-0">
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-sm text-slate-600">
            70 × 100 cm (27.56 × 39.37 in). Print → choose &quot;Save as PDF&quot;
            for a print-shop file, or download the 4134 × 5906 px PNG.
          </p>
          {note}
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
            🖨️ Download / Print
          </PrintButton>
          <a
            href={pngHref}
            className="rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:opacity-95"
          >
            ⬇️ PNG (150 DPI)
          </a>
        </div>
      </div>
      <p className="text-xs text-slate-500 print:hidden">
        <Link href={backHref} className="underline">
          ← {backLabel}
        </Link>
      </p>
      <div className="overflow-x-auto">
        <div className="gd-poster-zoom">{children}</div>
      </div>
    </div>
  );
}
