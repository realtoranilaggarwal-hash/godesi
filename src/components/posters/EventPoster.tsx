/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import type { PosterSize } from "@/lib/posters";
import { POSTER_SIZES } from "@/lib/posters";
import { GodesiLogoPill, PosterSheet, QrCard, fitText, posterShadow } from "./PosterParts";

export type EventPosterProps = {
  u: number;
  size: PosterSize;
  fontFamily?: string;
  title: string;
  dateLine: string;
  venueLine: string;
  placeLine: string;
  sellsElsewhere?: boolean;
  eventUrl: string;
  qr: string;
  godesiLogo: string;
  qrBadge: string;
};

const LABEL = "Scan to buy tickets on Godesi.com";
const ELSEWHERE_LABEL = "Scan for tickets & details";

/** "New Year Party" wall poster with one big QR to the event's ticket page. */
export function EventPoster(p: EventPosterProps) {
  const { u } = p;
  const square = p.size === "square";
  const { width, height } = POSTER_SIZES[p.size];
  const inner = width - (square ? 1.6 : 2.6);
  const m = square
    ? { pad: 0.8, logo: 0.9, headline: 1.85, title: fitText(p.title, inner, 0.9), date: 0.55, venue: 0.48, qr: 7.2, label: 0.5, caption: 0.38 }
    : { pad: 1.3, logo: 1.8, headline: 3.4, title: fitText(p.title, inner, 1.6), date: 1, venue: 0.8, qr: 12, label: 0.95, caption: 0.62 };

  return (
    <PosterSheet u={u} width={width} height={height} padding={m.pad} fontFamily={p.fontFamily}>
      <GodesiLogoPill u={u} src={p.godesiLogo} height={m.logo} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
            fontSize: m.headline * u,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: -0.02 * m.headline * u,
            color: "#fde68a",
            ...posterShadow(u, "textShadow", 0.08, 0.3, "rgba(0,0,0,0.3)"),
            maxWidth: inner * u,
          }}
        >
          New Year Party
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
            marginTop: m.title * 0.35 * u,
            fontSize: m.title * u,
            fontWeight: 800,
            lineHeight: 1.1,
            maxWidth: inner * u,
          }}
        >
          {p.title}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", fontSize: m.date * u, fontWeight: 800 }}>{p.dateLine}</div>
        {p.venueLine ? (
          <div style={{ display: "flex", justifyContent: "center", marginTop: m.venue * 0.3 * u, fontSize: m.venue * u, fontWeight: 600 }}>
            {p.venueLine}
          </div>
        ) : null}
        {p.placeLine ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: m.venue * 0.15 * u,
              fontSize: m.venue * 0.8 * u,
              fontWeight: 400,
              opacity: 0.92,
            }}
          >
            {p.placeLine}
          </div>
        ) : null}
      </div>

      <QrCard
        u={u}
        qr={p.qr}
        badge={p.qrBadge}
        size={m.qr}
        label={p.sellsElsewhere ? ELSEWHERE_LABEL : LABEL}
        labelSize={m.label}
        caption={p.eventUrl}
        captionSize={fitText(p.eventUrl, m.qr, m.caption, 1)}
      />
    </PosterSheet>
  );
}
