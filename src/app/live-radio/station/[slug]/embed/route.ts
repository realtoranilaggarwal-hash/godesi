import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { siteUrl } from "@/lib/format";
import { RADIO_WIDGET_LOGO } from "@/lib/radioWidgetLogo";
import { findUsaStation, usaPlace, usaStationPath } from "@/lib/usaRadio";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * "Promoted by GoDesi.com" player a station frames on its own website. The
 * audio comes straight from the station's stream; the logo and QR code are
 * inlined so the host page makes no other request to Godesi.
 */
export async function GET(
  _request: Request,
  { params }: { params: { slug: string } },
) {
  const entry = findUsaStation(params.slug);
  if (!entry) return new NextResponse("Station not found", { status: 404 });

  const page = `${siteUrl()}${usaStationPath(entry.id)}?src=widget`;
  const qr = await QRCode.toString(page, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  const name = escapeHtml(entry.station.name);
  const place = escapeHtml(
    [usaPlace(entry), entry.languages.join(" · ")].filter(Boolean).join(" · "),
  );

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} — live on GoDesi.com</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:transparent}
.card{max-width:320px;border:1px solid #a7f3d0;border-radius:14px;padding:12px;background:linear-gradient(135deg,#ecfdf5,#fff 55%,#f0f9ff);color:#0f172a}
.top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.live{font-size:11px;font-weight:800;color:#b91c1c;letter-spacing:.04em}
.live:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#dc2626;margin-right:4px}
h1{font-size:16px;margin:8px 0 2px;line-height:1.2}p{margin:0}
.place{font-size:12px;color:#475569}
.row{display:flex;align-items:center;gap:10px;margin-top:10px}
button{border:0;border-radius:10px;background:#059669;color:#fff;font-weight:800;font-size:14px;padding:10px 14px;cursor:pointer;flex:1}
button:hover{background:#047857}
.qr{width:64px;height:64px;flex:none;background:#fff;padding:3px;border-radius:6px}.qr svg{width:100%;height:100%;display:block}
.foot{margin-top:10px;font-size:11px;color:#475569;display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 6px}
a{color:#047857;font-weight:700;text-decoration:none}a:hover{text-decoration:underline}
</style></head><body><div class="card">
<div class="top"><a href="${page}" target="_blank" rel="noopener"><img src="${RADIO_WIDGET_LOGO}" alt="GoDesi.com" width="102" height="30"></a><span class="live">LIVE</span></div>
<h1>${name}</h1><p class="place">${place}</p>
<div class="row"><button type="button" id="play">▶ Listen live</button><a class="qr" href="${page}" target="_blank" rel="noopener" title="Scan to listen on GoDesi.com">${qr}</a></div>
<div class="foot"><span>Promoted by <a href="${page}" target="_blank" rel="noopener">GoDesi.com</a></span><span>Scan to listen on your phone</span></div>
<audio id="audio" preload="none" src="${escapeHtml(entry.src)}"></audio>
</div><script>
var a=document.getElementById("audio"),b=document.getElementById("play");
b.onclick=function(){if(a.paused){b.textContent="Connecting…";a.play().then(function(){b.textContent="❚❚ Pause"}).catch(function(){b.textContent="▶ Listen live"})}else{a.pause();b.textContent="▶ Listen live"}};
</script></body></html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
