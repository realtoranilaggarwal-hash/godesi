/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import type { CSSProperties, ReactNode } from "react";

/**
 * Building blocks shared by the HTML posters and their next/og PNG twins, so
 * both print the same layout. Only inline styles that Satori understands, and
 * every element with more than one child is a flex box. Lengths are inches
 * times `u` (pixels per inch: 96 for CSS, 150 for the PNG).
 */

export const POSTER_GRADIENT = "linear-gradient(135deg, #f97316 0%, #e11d48 50%, #4f46e5 100%)";
export const POSTER_INK = "#1e1b4b";

/** Blurred shadows make next/og take ~40 s at 150 DPI, so only the HTML poster (96 px/in) draws them. */
export function posterShadow(u: number, key: "boxShadow" | "textShadow", y: number, blur: number, color: string) {
  return u > 96 ? {} : { [key]: `0 ${y * u}px ${blur * u}px ${color}` };
}

export function PosterSheet({
  u,
  width,
  height,
  padding,
  fontFamily,
  children,
}: {
  u: number;
  width: number;
  height: number;
  padding: number;
  fontFamily?: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        width: width * u,
        height: height * u,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: padding * u,
        background: POSTER_GRADIENT,
        color: "#ffffff",
        overflow: "hidden",
        boxSizing: "border-box",
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
        ...(fontFamily ? { fontFamily } : {}),
      } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** A white QR card: the code (with its own quiet zone), the GoDesi badge in the middle and a label. */
export function QrCard({
  u,
  qr,
  badge,
  size,
  label,
  labelSize,
  caption,
  captionSize,
}: {
  u: number;
  qr: string;
  badge: string;
  size: number;
  label: string;
  labelSize: number;
  caption?: string;
  captionSize?: number;
}) {
  const badgeSize = size * 0.2;
  const pad = size * 0.05;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "#ffffff",
        borderRadius: size * 0.06 * u,
        padding: pad * u,
        ...posterShadow(u, "boxShadow", 0.15, 0.5, "rgba(30, 27, 75, 0.35)"),
      }}
    >
      <div style={{ display: "flex", position: "relative", width: size * u, height: size * u }}>
        <img src={qr} width={size * u} height={size * u} style={{ width: size * u, height: size * u }} />
        <div
          style={{
            position: "absolute",
            left: ((size - badgeSize) / 2) * u,
            top: ((size - badgeSize) / 2) * u,
            width: badgeSize * u,
            height: badgeSize * u,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffffff",
            borderRadius: badgeSize * 0.18 * u,
            border: `${badgeSize * 0.05 * u}px solid #e11d48`,
            boxSizing: "border-box",
          }}
        >
          <img
            src={badge}
            width={badgeSize * 0.78 * u}
            height={badgeSize * 0.78 * u}
            style={{ width: badgeSize * 0.78 * u, height: badgeSize * 0.78 * u }}
          />
        </div>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: pad * 0.6 * u,
          maxWidth: size * u,
          textAlign: "center",
          justifyContent: "center",
          fontSize: labelSize * u,
          fontWeight: 800,
          lineHeight: 1.15,
          color: POSTER_INK,
        }}
      >
        {label}
      </div>
      {caption ? (
        <div
          style={{
            display: "flex",
            marginTop: pad * 0.25 * u,
            maxWidth: size * u,
            justifyContent: "center",
            fontSize: (captionSize ?? labelSize * 0.6) * u,
            fontWeight: 600,
            color: "#e11d48",
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
}

/** The GoDesi wordmark on a white pill. The logo file is 1355 × 400. */
export function GodesiLogoPill({ u, src, height }: { u: number; src: string; height: number }) {
  const width = height * (1355 / 400);
  return (
    <div
      style={{
        display: "flex",
        background: "#ffffff",
        borderRadius: height * 0.5 * u,
        padding: `${height * 0.18 * u}px ${height * 0.45 * u}px`,
      }}
    >
      <img src={src} width={width * u} height={height * u} style={{ width: width * u, height: height * u }} />
    </div>
  );
}

/** Font size (inches) that keeps a name to about two lines across `width` inches. */
export function fitText(text: string, width: number, max: number, lines = 2) {
  // Inter's bold glyphs average about 0.58 em wide.
  const perLine = Math.max(1, Math.ceil(text.length / lines));
  return Math.min(max, width / (perLine * 0.58));
}
