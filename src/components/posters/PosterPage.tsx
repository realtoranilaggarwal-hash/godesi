import Link from "next/link";
import type { ReactNode } from "react";
import { PrintButton } from "@/components/PrintButton";
import { CSS_PX_PER_INCH, POSTER_SIZES, posterPixels, type PosterSize } from "@/lib/posters";
import { PosterPreview } from "./PosterPreview";

/**
 * Screen wrapper for a printable poster: size switcher, Print / PDF and PNG
 * buttons, and print CSS that sets the paper to the poster's exact size and
 * prints nothing but the poster.
 */
export function PosterPage({
  title,
  size,
  pageHref,
  pngHref,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  size: PosterSize;
  pageHref: (size: PosterSize) => string;
  pngHref: (size: PosterSize) => string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  const { width, height, label } = POSTER_SIZES[size];
  const png = posterPixels(size);
  const maxWidth = size === "square" ? "max-w-xl" : "max-w-2xl";

  return (
    <div className={`mx-auto ${maxWidth} space-y-4 px-4 py-6`}>
      <style>{`
        @page { size: ${width}in ${height}in; margin: 0; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; min-height: 0 !important; }
          body *:not(:has(.poster-sheet)):not(.poster-sheet):not(.poster-sheet *) { display: none !important; }
          body *:has(.poster-sheet) {
            display: block !important; position: static !important; margin: 0 !important; padding: 0 !important;
            border: 0 !important; width: auto !important; max-width: none !important; height: auto !important;
            min-height: 0 !important; overflow: visible !important; transform: none !important; box-shadow: none !important;
          }
          .poster-sheet { transform: none !important; break-inside: avoid; }
          .poster-sheet, .poster-sheet * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <div className="no-print space-y-3">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-sm text-slate-600">
            Prints at {label}. Choose <b>Save as PDF</b> in the print dialog — the paper size is set for you.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(POSTER_SIZES) as PosterSize[]).map((option) => (
            <Link
              key={option}
              href={pageHref(option)}
              className={`rounded-xl px-4 py-2 text-sm font-bold ${
                option === size ? "bg-indigo-600 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {option === "large" ? "70 × 100 cm" : "50 × 50 cm"}
            </Link>
          ))}
          <PrintButton className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 print:hidden">
            Download / Print (PDF)
          </PrintButton>
          <a
            href={pngHref(size)}
            className="rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-600 px-4 py-2 text-sm font-bold text-white hover:opacity-95"
          >
            {`PNG ${png.width} × ${png.height}`}
          </a>
        </div>
        <p className="text-xs text-slate-500">
          <Link href={backHref} className="underline">
            {backLabel}
          </Link>
        </p>
      </div>

      <PosterPreview widthPx={width * CSS_PX_PER_INCH} heightPx={height * CSS_PX_PER_INCH}>
        {children}
      </PosterPreview>
    </div>
  );
}
