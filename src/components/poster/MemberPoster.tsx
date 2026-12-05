/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import type { CSSProperties } from "react";
import {
  BRAND_GRADIENT,
  imgSize,
  lengths,
  POSTER_H,
  POSTER_W,
  posterFont,
  type PosterBusiness,
  type Unit,
} from "@/lib/poster";

const WHY = [
  { icon: "🌐", title: "Free page", body: "godesi.com/yourname" },
  { icon: "📱", title: "QR code", body: "For cards & windows" },
  { icon: "💬", title: "WhatsApp", body: "Chat in one tap" },
  { icon: "📒", title: "Directory", body: "Found by shoppers" },
  { icon: "📝", title: "Buyer requests", body: "Leads from real buyers" },
];

/** Biggest name size that still fits in a line or two. */
function nameSize(name: string, withLogo: boolean) {
  const n = name.length + (withLogo ? 8 : 0);
  if (n <= 16) return 270;
  if (n <= 24) return 220;
  if (n <= 36) return 180;
  return 140;
}

export type MemberPosterImages = {
  godesiLogo: string | null;
  qrLogo: string | null;
  businessLogo: string | null;
  visitQr: string;
  reviewQr: string | null;
};

/**
 * The 70 × 100 cm "Proud member" wall poster. Flex boxes and inline styles
 * only, so the same tree prints from the browser and renders through next/og.
 */
export function MemberPoster({
  u,
  business,
  images,
  printedUrl,
}: {
  u: Unit;
  business: Pick<PosterBusiness, "name" | "category" | "city" | "state">;
  images: MemberPosterImages;
  printedUrl: string;
}) {
  const flex: CSSProperties = { display: "flex", flexShrink: 0 };
  const col: CSSProperties = { ...flex, flexDirection: "column", alignItems: "center" };
  const center: CSSProperties = { ...flex, textAlign: "center", justifyContent: "center" };
  const where = [business.city, business.state].filter(Boolean).join(", ");
  const welcome = `Welcome to ${business.name} — your ${business.category.toLowerCase()} in ${business.city}`;
  const twoQrs = Boolean(images.reviewQr);
  const qrSize = twoQrs ? 720 : 960;
  const quiet = 80;
  const logo = Boolean(images.businessLogo);

  const qrCard = (src: string, label: string, sub: string, withLogo: boolean, accent: string) => (
    <div style={{ ...col, width: u(twoQrs ? 1200 : 2200), gap: u(30) }}>
      <div style={{ ...center, fontSize: u(88), fontWeight: 900, color: "#0f172a", lineHeight: 1.1 }}>
        {label}
      </div>
      <div style={{ ...flex, padding: u(22), borderRadius: u(90), background: accent }}>
        <div style={{ ...flex, position: "relative", background: "#ffffff", borderRadius: u(70), padding: u(quiet) }}>
          <img src={src} {...imgSize(u, qrSize)} style={{ width: u(qrSize), height: u(qrSize) }} />
          {withLogo && images.qrLogo ? (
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
                borderRadius: u(30),
                border: `${lengths(u, 8)} solid #e11d48`,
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
      <div style={{ ...center, fontSize: u(twoQrs ? 46 : 54), fontWeight: 700, color: "#475569" }}>{sub}</div>
    </div>
  );

  return (
    <div
      className="gd-poster"
      style={{
        ...col,
        width: u(POSTER_W),
        height: u(POSTER_H),
        background: "#ffffff",
        color: "#0f172a",
        fontFamily: posterFont(u),
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* Header band */}
      <div style={{ ...col, width: "100%", background: BRAND_GRADIENT, padding: lengths(u, 100, 120, 80), gap: u(40) }}>
        <div style={{ ...flex, background: "#ffffff", borderRadius: u(70), padding: lengths(u, 30, 80) }}>
          {images.godesiLogo ? (
            <img src={images.godesiLogo} {...imgSize(u, 678, 200)} style={{ width: u(678), height: u(200) }} />
          ) : (
            <div style={{ ...flex, fontSize: u(170), fontWeight: 900, color: "#e11d48" }}>GoDesi</div>
          )}
        </div>
        <div style={{ ...center, fontSize: u(135), fontWeight: 900, color: "#ffffff", lineHeight: 1.15 }}>
          Proud Member of Godesi.com
        </div>
      </div>

      {/* Business */}
      <div style={{ ...col, width: "100%", padding: lengths(u, 0, 150), marginTop: u(70) }}>
        <div style={{ ...flex, alignItems: "center", justifyContent: "center", gap: u(80) }}>
          {logo ? (
            <div
              style={{
                ...flex,
                width: u(500),
                height: u(500),
                alignItems: "center",
                justifyContent: "center",
                background: "#ffffff",
                borderRadius: u(70),
                border: `${lengths(u, 6)} solid #e2e8f0`,
                overflow: "hidden",
              }}
            >
              <img
                src={images.businessLogo ?? ""}
                {...imgSize(u, 470)}
                style={{ width: u(470), height: u(470), objectFit: "contain" }}
              />
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: logo ? "flex-start" : "center",
              maxWidth: u(logo ? 1800 : 2456),
            }}
          >
            <div
              style={{
                ...flex,
                fontSize: u(nameSize(business.name, logo)),
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: u(-2),
                textAlign: logo ? "left" : "center",
                justifyContent: logo ? "flex-start" : "center",
              }}
            >
              {business.name}
            </div>
            <div style={{ ...flex, marginTop: u(30), fontSize: u(100), fontWeight: 700, color: "#e11d48" }}>
              {business.category}
            </div>
            {where ? (
              <div style={{ ...flex, marginTop: u(8), fontSize: u(85), fontWeight: 500, color: "#475569" }}>
                📍 {where}
              </div>
            ) : null}
          </div>
        </div>
        <div
          style={{
            ...center,
            marginTop: u(40),
            fontSize: u(welcome.length > 64 ? 80 : 96),
            fontWeight: 700,
            color: "#312e81",
            lineHeight: 1.2,
          }}
        >
          {welcome}
        </div>
      </div>

      {/* QR codes */}
      <div
        style={{
          display: "flex",
          flexGrow: 1,
          width: "100%",
          alignItems: "center",
          justifyContent: twoQrs ? "space-between" : "center",
          padding: lengths(u, 30, 150),
        }}
      >
        {qrCard(images.visitQr, "Scan to visit us on Godesi", printedUrl, true, BRAND_GRADIENT)}
        {images.reviewQr
          ? qrCard(
              images.reviewQr,
              "Leave us a Google review",
              "⭐⭐⭐⭐⭐  Thank you!",
              false,
              "linear-gradient(90deg, #4285f4 0%, #34a853 35%, #fbbc05 65%, #ea4335 100%)",
            )
          : null}
      </div>

      {/* Why join */}
      <div
        style={{
          ...col,
          width: "100%",
          background: "#fff7ed",
          borderTop: `${lengths(u, 8)} solid #fed7aa`,
          padding: lengths(u, 60, 110, 70),
          gap: u(36),
        }}
      >
        <div style={{ ...center, fontSize: u(88), fontWeight: 900, color: "#9a3412" }}>
          Why join Godesi? Your business page is free.
        </div>
        <div style={{ ...flex, width: "100%", justifyContent: "space-between" }}>
          {WHY.map((item) => (
            <div key={item.title} style={{ ...col, width: u(490), gap: u(10) }}>
              <div style={{ ...flex, fontSize: u(100), lineHeight: 1.1 }}>{item.icon}</div>
              <div style={{ ...center, fontSize: u(58), fontWeight: 900, lineHeight: 1.15 }}>{item.title}</div>
              <div style={{ ...center, fontSize: u(44), fontWeight: 500, color: "#57534e", lineHeight: 1.2 }}>
                {item.body}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer band */}
      <div
        style={{
          ...center,
          width: "100%",
          alignItems: "center",
          background: BRAND_GRADIENT,
          color: "#ffffff",
          padding: lengths(u, 55, 120),
          fontSize: u(76),
          fontWeight: 900,
        }}
      >
        List your business free at godesi.com
      </div>
    </div>
  );
}
