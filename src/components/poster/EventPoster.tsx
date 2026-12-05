/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import type { CSSProperties } from "react";
import {
  BRAND_GRADIENT_TALL,
  imgSize,
  lengths,
  POSTER_H,
  POSTER_W,
  posterFont,
  type Unit,
} from "@/lib/poster";

function titleSize(title: string) {
  if (title.length <= 32) return 120;
  if (title.length <= 56) return 105;
  return 88;
}

/**
 * The 70 × 100 cm event poster: big headline, date and venue, and one large
 * QR to the ticket page. Same flex-only rules as the member poster.
 */
export function EventPoster({
  u,
  title,
  lines,
  venue,
  images,
  printedUrl,
}: {
  u: Unit;
  title: string;
  lines: { headline: string; date: string; times: string; place: string };
  venue: string;
  images: { godesiLogo: string | null; qrLogo: string | null; ticketsQr: string };
  printedUrl: string;
}) {
  const flex: CSSProperties = { display: "flex", flexShrink: 0 };
  const col: CSSProperties = { ...flex, flexDirection: "column", alignItems: "center" };
  const center: CSSProperties = { ...flex, textAlign: "center", justifyContent: "center", maxWidth: u(2416) };
  const qrSize = 1180;
  const quiet = 60;

  return (
    <div
      className="gd-poster"
      style={{
        ...col,
        width: u(POSTER_W),
        height: u(POSTER_H),
        background: BRAND_GRADIENT_TALL,
        color: "#ffffff",
        fontFamily: posterFont(u),
        overflow: "hidden",
        boxSizing: "border-box",
        padding: lengths(u, 140, 170, 130),
      }}
    >
      <div style={{ ...col, gap: u(40) }}>
        <div style={{ ...flex, background: "#ffffff", borderRadius: u(60), padding: lengths(u, 30, 70) }}>
          {images.godesiLogo ? (
            <img src={images.godesiLogo} {...imgSize(u, 610, 180)} style={{ width: u(610), height: u(180) }} />
          ) : (
            <div style={{ ...flex, fontSize: u(150), fontWeight: 900, color: "#e11d48" }}>GoDesi</div>
          )}
        </div>
        <div style={{ ...flex, fontSize: u(62), fontWeight: 700, letterSpacing: u(12), color: "#fde68a" }}>
          ✨ GODESI.COM PRESENTS ✨
        </div>
      </div>

      <div
        style={{
          ...center,
          marginTop: u(50),
          fontSize: u(lines.headline.length > 14 ? 260 : 310),
          fontWeight: 900,
          lineHeight: 1,
          letterSpacing: u(-5),
        }}
      >
        {lines.headline}
      </div>
      <div
        style={{
          ...center,
          marginTop: u(40),
          fontSize: u(titleSize(title)),
          fontWeight: 900,
          lineHeight: 1.1,
          color: "#fde68a",
        }}
      >
        {title}
      </div>

      <div style={{ ...col, marginTop: u(60), gap: u(12) }}>
        <div style={{ ...center, fontSize: u(110), fontWeight: 900 }}>{lines.date}</div>
        <div style={{ ...center, fontSize: u(90), fontWeight: 700 }}>{lines.times}</div>
        <div style={{ ...center, marginTop: u(30), fontSize: u(100), fontWeight: 900 }}>📍 {venue}</div>
        {lines.place ? (
          <div style={{ ...center, fontSize: u(68), fontWeight: 500, color: "#e0e7ff" }}>{lines.place}</div>
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexGrow: 1, justifyContent: "center" }}>
        <div
          style={{
            ...col,
            background: "#ffffff",
            borderRadius: u(100),
            padding: lengths(u, 60, 90, 70),
            boxShadow: "0 0.3in 0.8in rgba(30,27,75,0.35)",
          }}
        >
          <div style={{ ...center, fontSize: u(95), fontWeight: 900, color: "#0f172a", lineHeight: 1.15, maxWidth: u(qrSize + 2 * quiet) }}>
            Scan to buy tickets on Godesi.com
          </div>
          <div style={{ ...flex, position: "relative", marginTop: u(30), padding: u(quiet) }}>
            <img src={images.ticketsQr} {...imgSize(u, qrSize)} style={{ width: u(qrSize), height: u(qrSize) }} />
            {images.qrLogo ? (
              <div
                style={{
                  ...flex,
                  position: "absolute",
                  left: u(quiet + qrSize * 0.39),
                  top: u(quiet + qrSize * 0.39),
                  width: u(qrSize * 0.22),
                  height: u(qrSize * 0.22),
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#ffffff",
                  borderRadius: u(32),
                  border: `${lengths(u, 9)} solid #e11d48`,
                }}
              >
                <img
                  src={images.qrLogo}
                  {...imgSize(u, qrSize * 0.17)}
                  style={{ width: u(qrSize * 0.17), height: u(qrSize * 0.17) }}
                />
              </div>
            ) : null}
          </div>
        </div>
        <div style={{ ...center, marginTop: u(50), fontSize: u(60), fontWeight: 700, color: "#e0e7ff" }}>
          Can&apos;t scan? Type this into your browser:
        </div>
        <div style={{ ...center, marginTop: u(8), fontSize: u(printedUrl.length > 44 ? 76 : 92), fontWeight: 900 }}>
          {printedUrl}
        </div>
      </div>
    </div>
  );
}
