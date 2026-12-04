"""Draws the Academy series covers into public/images/academy/<key>.jpg (1200x630).

Run from the repo root: python3 scripts/make-academy-covers.py
Needs node (npx tsx), google-chrome and ImageMagick `convert`.
"""
import html, json, pathlib, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H = 1200, 630
OUT = ROOT / "public/images/academy"

SERIES = json.loads(subprocess.check_output(
    ["npx", "tsx", "-e", 'import {ACADEMY_SERIES, ACADEMY} from "./src/lib/academy"; console.log(JSON.stringify({s: ACADEMY_SERIES, a: ACADEMY}))'],
    cwd=ROOT, text=True,
).strip().splitlines()[-1])

ICONS = {
    "money-matters-monday": '<circle cx="70" cy="70" r="70" fill="#fff" fill-opacity=".95"/><text x="70" y="98" text-anchor="middle" font-size="86" font-weight="900" fill="{c}" font-family="Georgia, serif">$</text>',
    "mortgage-tuesday": '<path d="M0 60 L70 0 L140 60 V140 H0Z" fill="#fff" fill-opacity=".95"/><rect x="55" y="85" width="30" height="55" fill="{c}"/><rect x="18" y="72" width="26" height="22" fill="{c}" opacity=".7"/><rect x="96" y="72" width="26" height="22" fill="{c}" opacity=".7"/>',
    "wealth-wednesday": '<rect x="0" y="0" width="140" height="140" rx="16" fill="#fff" fill-opacity=".95"/><g fill="{c}"><rect x="20" y="90" width="20" height="32"/><rect x="50" y="70" width="20" height="52"/><rect x="80" y="48" width="20" height="74"/><rect x="110" y="24" width="14" height="98"/></g>',
    "homeowner-protection-thursday": '<path d="M70 0 L140 25 V70 C140 115 105 140 70 150 C35 140 0 115 0 70 V25Z" fill="#fff" fill-opacity=".95"/><path d="M30 80 L70 46 L110 80 V112 H30Z" fill="{c}"/><rect x="62" y="88" width="16" height="24" fill="#fff"/>',
    "financial-freedom-friday": '<circle cx="70" cy="70" r="70" fill="#fff" fill-opacity=".95"/><path d="M30 96 L58 66 L78 82 L112 40" stroke="{c}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 38 H114 V60" stroke="{c}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    "real-estate-saturday": '<circle cx="45" cy="70" r="40" fill="#fff" fill-opacity=".95"/><circle cx="45" cy="70" r="15" fill="{c}"/><rect x="78" y="62" width="62" height="16" fill="#fff" fill-opacity=".95"/><rect x="112" y="78" width="12" height="22" fill="#fff" fill-opacity=".95"/><rect x="128" y="78" width="10" height="16" fill="#fff" fill-opacity=".95"/>',
    "business-networking-sunday": '<circle cx="70" cy="70" r="70" fill="#fff" fill-opacity=".95"/><g fill="{c}"><circle cx="45" cy="52" r="15"/><path d="M20 112 a25 25 0 0 1 50 0Z"/><circle cx="95" cy="52" r="15"/><path d="M70 112 a25 25 0 0 1 50 0Z"/><circle cx="70" cy="76" r="10" opacity=".7"/><path d="M54 116 a16 16 0 0 1 32 0Z" opacity=".7"/></g>',
}

def page(s, a):
    icon = ICONS[s["key"]].replace("{c}", s["color"])
    e = html.escape
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;width:{W}px;height:{H}px;font-family:Helvetica,Arial,sans-serif;background:#0f172a;color:#fff;overflow:hidden;position:relative}}
.band{{position:absolute;left:0;top:0;bottom:0;width:18px;background:{s['color']}}}
.glow{{position:absolute;right:-160px;top:-160px;width:620px;height:620px;border-radius:50%;background:{s['color']};opacity:.35}}
.icon{{position:absolute;right:110px;top:150px}}
.wrap{{position:absolute;left:80px;top:60px;width:720px}}
.brand{{font-size:24px;font-weight:800;letter-spacing:3px;text-transform:uppercase;color:#fbbf24}}
h1{{font-size:78px;line-height:1.02;margin:22px 0 18px;font-weight:900}}
.tag{{font-size:28px;color:#fde68a;font-weight:700;line-height:1.3}}
.meta{{position:absolute;left:80px;bottom:56px;font-size:28px;font-weight:800}}
.pill{{display:inline-block;background:#fbbf24;color:#0f172a;border-radius:999px;padding:10px 22px;margin-right:14px}}
.site{{position:absolute;right:70px;bottom:62px;font-size:26px;font-weight:800;color:#e2e8f0}}
</style></head><body><div class="band"></div><div class="glow"></div>
<svg class="icon" width="300" height="320" viewBox="-5 -5 150 160">{icon}</svg>
<div class="wrap"><div class="brand">{e(a['name'])}</div><h1>{e(s['title'])}</h1>
<div class="tag">{e(a['tagline'])}</div></div>
<div class="meta"><span class="pill">FREE</span>Every {e(s['dayName'])} · 5–7 PM · Register on GoDesi.com</div>
<div class="site"></div></body></html>"""

OUT.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for s in SERIES["s"]:
        src = pathlib.Path(tmp) / f"{s['key']}.html"
        png = pathlib.Path(tmp) / f"{s['key']}.png"
        src.write_text(page(s, SERIES["a"]))
        subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        f"--window-size={W},{H}", f"--screenshot={png}", src.as_uri()],
                       check=True, capture_output=True)
        subprocess.run(["convert", str(png), "-crop", f"{W}x{H}+0+0", "-quality", "86", str(OUT / f"{s['key']}.jpg")], check=True)
        print("wrote", OUT / f"{s['key']}.jpg")
