/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import type { PosterSize } from "@/lib/posters";
import { POSTER_SIZES, WHY_JOIN } from "@/lib/posters";
import { GodesiLogoPill, POSTER_INK, PosterSheet, QrCard, fitText, posterShadow } from "./PosterParts";

export type MemberPosterProps = {
  u: number;
  size: PosterSize;
  fontFamily?: string;
  name: string;
  category: string;
  place: string;
  welcome: string;
  profileUrl: string;
  visitQr: string;
  reviewQr: string | null;
  godesiLogo: string;
  qrBadge: string;
  businessLogo: string | null;
};

const SQUARE_FOOTER = "Join free at godesi.com — your page, QR code & WhatsApp button";

function BusinessLogo({ u, src, name, size }: { u: number; src: string | null; name: string; size: number }) {
  if (src) {
    return (
      <img
        src={src}
        width={size * u}
        height={size * u}
        style={{
          width: size * u,
          height: size * u,
          objectFit: "cover",
          borderRadius: size * 0.16 * u,
          border: `${size * 0.03 * u}px solid #fde68a`,
          flexShrink: 0,
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size * u,
        height: size * u,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: size * 0.16 * u,
        background: "linear-gradient(135deg, #f97316, #e11d48)",
        color: "#ffffff",
        fontSize: size * 0.55 * u,
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {name.trim().charAt(0).toUpperCase() || "G"}
    </div>
  );
}

/** "Proud Member of Godesi.com" wall poster for a paid member business. */
export function MemberPoster(props: MemberPosterProps) {
  return props.size === "square" ? <SquareMemberPoster {...props} /> : <LargeMemberPoster {...props} />;
}

function LargeMemberPoster(p: MemberPosterProps) {
  const { u } = p;
  const { width, height } = POSTER_SIZES.large;
  const nameSize = fitText(p.name, 15, 2.4);
  const qrSize = p.reviewQr ? 9 : 11;
  return (
    <PosterSheet u={u} width={width} height={height} padding={1.3} fontFamily={p.fontFamily}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <GodesiLogoPill u={u} src={p.godesiLogo} height={2} />
        <div
          style={{
            display: "flex",
            marginTop: 0.5 * u,
            fontSize: 1.4 * u,
            fontWeight: 800,
            letterSpacing: 0.04 * u,
            textTransform: "uppercase",
            ...posterShadow(u, "textShadow", 0.06, 0.2, "rgba(0,0,0,0.25)"),
          }}
        >
          Proud Member of Godesi.com
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          background: "#ffffff",
          color: POSTER_INK,
          borderRadius: 1 * u,
          padding: `${0.8 * u}px ${1 * u}px`,
          ...posterShadow(u, "boxShadow", 0.15, 0.5, "rgba(30, 27, 75, 0.35)"),
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <BusinessLogo u={u} src={p.businessLogo} name={p.name} size={4.5} />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 0.9 * u, flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", fontSize: nameSize * u, fontWeight: 800, lineHeight: 1.08 }}>{p.name}</div>
            <div
              style={{
                display: "flex",
                marginTop: 0.3 * u,
                fontSize: 1 * u,
                fontWeight: 600,
                color: "#e11d48",
                lineHeight: 1.15,
              }}
            >
              {`${p.category} · ${p.place}`}
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
            marginTop: 0.6 * u,
            paddingTop: 0.5 * u,
            borderTop: `${0.04 * u}px solid #e2e8f0`,
            fontSize: 0.9 * u,
            fontWeight: 600,
            lineHeight: 1.2,
            color: "#4338ca",
          }}
        >
          {p.welcome}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", width: "100%" }}>
        <QrCard
          u={u}
          qr={p.visitQr}
          badge={p.qrBadge}
          size={qrSize}
          label="Scan to visit us on Godesi"
          labelSize={0.8}
          caption={p.profileUrl}
          captionSize={fitText(p.profileUrl, qrSize, 0.5, 1)}
        />
        {p.reviewQr ? (
          <div style={{ display: "flex", marginLeft: 1.5 * u }}>
            <QrCard u={u} qr={p.reviewQr} badge={p.qrBadge} size={qrSize} label="Leave us a Google review" labelSize={0.8} caption="Thank you!" captionSize={0.5} />
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          background: "rgba(30, 27, 75, 0.35)",
          borderRadius: 0.8 * u,
          padding: `${0.6 * u}px ${0.9 * u}px`,
        }}
      >
        <div style={{ display: "flex", fontSize: 0.9 * u, fontWeight: 800, color: "#fde68a" }}>Why join Godesi?</div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", marginTop: 0.2 * u }}>
          {WHY_JOIN.map((point) => (
            <div key={point} style={{ display: "flex", alignItems: "flex-start", width: "48%", marginTop: 0.25 * u }}>
              <div
                style={{
                  display: "flex",
                  width: 0.32 * u,
                  height: 0.32 * u,
                  marginTop: 0.16 * u,
                  marginRight: 0.3 * u,
                  borderRadius: 0.16 * u,
                  background: "#fde68a",
                  flexShrink: 0,
                }}
              />
              <div style={{ display: "flex", fontSize: 0.58 * u, fontWeight: 600, lineHeight: 1.25 }}>{point}</div>
            </div>
          ))}
        </div>
      </div>
    </PosterSheet>
  );
}

function SquareMemberPoster(p: MemberPosterProps) {
  const { u } = p;
  const { width, height } = POSTER_SIZES.square;
  const nameSize = fitText(p.name, 12.5, 1.35);
  const qrSize = p.reviewQr ? 6.4 : 7.4;
  return (
    <PosterSheet u={u} width={width} height={height} padding={0.8} fontFamily={p.fontFamily}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <GodesiLogoPill u={u} src={p.godesiLogo} height={1.1} />
        <div style={{ display: "flex", marginLeft: 0.5 * u, fontSize: 0.95 * u, fontWeight: 800 }}>Member of Godesi.com</div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          width: "100%",
          background: "#ffffff",
          color: POSTER_INK,
          borderRadius: 0.6 * u,
          padding: `${0.5 * u}px ${0.6 * u}px`,
          ...posterShadow(u, "boxShadow", 0.1, 0.35, "rgba(30, 27, 75, 0.35)"),
        }}
      >
        <BusinessLogo u={u} src={p.businessLogo} name={p.name} size={2.6} />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 0.6 * u, flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", fontSize: nameSize * u, fontWeight: 800, lineHeight: 1.08 }}>{p.name}</div>
          <div style={{ display: "flex", marginTop: 0.2 * u, fontSize: 0.6 * u, fontWeight: 600, color: "#e11d48" }}>
            {`${p.category} · ${p.place}`}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", width: "100%" }}>
        <QrCard
          u={u}
          qr={p.visitQr}
          badge={p.qrBadge}
          size={qrSize}
          label="Scan to visit us on Godesi"
          labelSize={0.5}
          caption={p.profileUrl}
          captionSize={fitText(p.profileUrl, qrSize, 0.34, 1)}
        />
        {p.reviewQr ? (
          <div style={{ display: "flex", marginLeft: 1 * u }}>
            <QrCard u={u} qr={p.reviewQr} badge={p.qrBadge} size={qrSize} label="Leave us a Google review" labelSize={0.5} caption="Thank you!" captionSize={0.34} />
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", fontSize: 0.42 * u, fontWeight: 600, color: "#fde68a" }}>{SQUARE_FOOTER}</div>
    </PosterSheet>
  );
}
