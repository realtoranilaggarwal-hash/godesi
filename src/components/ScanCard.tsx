import { whatsappLink } from "@/lib/format";
import { BUSINESS_SOCIALS, SOCIAL_ICON_STYLES } from "@/lib/businessSocials";
import { PERSONAL_SOCIALS } from "@/lib/personalProfile";

export type ScanRow = {
  key: string;
  /** An ICON_PATHS name, or a short text glyph such as "f" or "in". */
  icon: string;
  text: string;
  sub: string;
  href: string;
};

/** Line icons (24px, stroke) so the card looks the same on every phone. */
const ICON_PATHS: Record<string, string> = {
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z",
  chat: "M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.7A8.4 8.4 0 1 1 21 11.5Z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm18 2-10 7L2 6",
  pin: "M12 22s7-5.6 7-12a7 7 0 1 0-14 0c0 6.4 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  globe:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z",
  camera:
    "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm5 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm5.5-9.5h0",
  store: "M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
};

/** Socials whose brand glyph is an emoji get a line icon instead. */
const KEY_ICONS: Record<string, string> = {
  websiteUrl: "globe",
  instagramUrl: "camera",
  mapsUrl: "pin",
  whatsappChannelUrl: "chat",
  snapchatUrl: "link",
  githubUrl: "link",
  aiLoungeUrl: "link",
};

function RowIcon({ icon }: { icon: string }) {
  const path = ICON_PATHS[icon];
  if (!path) return <>{icon}</>;
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

/** Social handles read best as "@name"; other links as a bare host/path. */
const HANDLE_KEYS = new Set([
  "instagramUrl",
  "tiktokUrl",
  "xUrl",
  "threadsUrl",
  "telegramUrl",
  "pinterestUrl",
  "snapchatUrl",
  "githubUrl",
  "youtubeUrl",
]);

function prettyLink(key: string, url: string) {
  let host = "";
  let parts: string[] = [];
  try {
    const parsed = new URL(url);
    host = parsed.hostname.replace(/^www\./i, "");
    parts = parsed.pathname.split("/").filter(Boolean);
  } catch {
    return url.length > 34 ? `${url.slice(0, 32)}…` : url;
  }
  if (HANDLE_KEYS.has(key) && parts.length) {
    const last = parts[parts.length - 1];
    return last.startsWith("@") ? last : `@${last}`;
  }
  const bare = [host, ...parts].join("/");
  return bare.length > 34 ? `${bare.slice(0, 32)}…` : bare;
}

function linkRows(
  socials: readonly { key: string; label: string; icon: string }[],
  source: Record<string, unknown>,
  skip: string[] = [],
): ScanRow[] {
  return socials.flatMap(({ key, label }) => {
    const url = source[key];
    if (typeof url !== "string" || !/^https?:\/\//i.test(url) || skip.includes(key)) {
      return [];
    }
    return [
      {
        key,
        icon: KEY_ICONS[key] ?? SOCIAL_ICON_STYLES[key]?.glyph ?? "link",
        text: prettyLink(key, url),
        sub: label,
        href: url,
      },
    ];
  });
}

type ScanBusiness = Record<string, unknown> & {
  name: string;
  whatsappNumber: string | null;
  phone: string | null;
  publicEmail: string | null;
  address: string | null;
  mapsUrl: string | null;
  city: string | null;
  state: string | null;
};

/** Contact rows for a business card; phone and email only when the plan shows them. */
export function businessScanRows(business: ScanBusiness, paidContact: boolean) {
  const rows: ScanRow[] = [];
  if (paidContact && business.phone) {
    rows.push({
      key: "phone",
      icon: "phone",
      text: business.phone,
      sub: "Call",
      href: `tel:${business.phone}`,
    });
  }
  if (business.whatsappNumber) {
    rows.push({
      key: "whatsapp",
      icon: "chat",
      text: business.whatsappNumber,
      sub: "WhatsApp chat",
      href: whatsappLink(
        business.whatsappNumber,
        `Hi ${business.name}, I scanned your GoDesi QR code.`,
      ),
    });
  }
  if (paidContact && business.publicEmail) {
    rows.push({
      key: "email",
      icon: "mail",
      text: business.publicEmail,
      sub: "Email",
      href: `mailto:${business.publicEmail}`,
    });
  }
  const place =
    business.address ??
    [business.city, business.state].filter(Boolean).join(", ");
  if (place) {
    rows.push({
      key: "address",
      icon: "pin",
      text: place,
      sub: "Directions",
      href:
        (business.mapsUrl && /^https?:\/\//i.test(business.mapsUrl)
          ? business.mapsUrl
          : null) ??
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name} ${place}`)}`,
    });
  }
  return [...rows, ...linkRows(BUSINESS_SOCIALS, business, ["mapsUrl"])];
}

/** Contact rows for a personal profile: WhatsApp, public links and their business. */
export function personalScanRows(
  user: Record<string, unknown> & {
    name: string;
    whatsappNumber: string | null;
    business?: { slug: string; name: string; status: string } | null;
  },
) {
  const rows: ScanRow[] = [];
  if (user.whatsappNumber) {
    rows.push({
      key: "whatsapp",
      icon: "chat",
      text: user.whatsappNumber,
      sub: "WhatsApp chat",
      href: whatsappLink(
        user.whatsappNumber,
        `Hi ${user.name}, I scanned your GoDesi QR code.`,
      ),
    });
  }
  rows.push(...linkRows(PERSONAL_SOCIALS, user));
  if (user.business?.status === "APPROVED") {
    rows.push({
      key: "business",
      icon: "store",
      text: user.business.name,
      sub: "My business on GoDesi",
      href: `/business/${user.business.slug}`,
    });
  }
  return rows;
}

/** Google avatars come as 96px squares; ask for a size that fills the card. */
export function largeAvatar(url: string | null) {
  return url ? url.replace(/=s\d+-c$/, "=s800-c") : null;
}

/**
 * What a phone shows after scanning a GoDesi QR code: a big photo, name and
 * title, one tap per contact line, and Save contact. The full profile follows
 * below it on the page.
 */
export function ScanCard({
  photo,
  name,
  title,
  rows,
  saveHref,
  preview = false,
}: {
  photo: string | null;
  name: string;
  title?: string | null;
  rows: ScanRow[];
  /** Null hides the button (e.g. a listing not approved yet). */
  saveHref: string | null;
  /** Owner preview: links are inert and the button doesn't stick. */
  preview?: boolean;
}) {
  const whatsapp = rows.find((row) => row.key === "whatsapp");
  return (
    <section
      aria-label={`${name} contact card`}
      className="overflow-clip rounded-3xl bg-white shadow-lg ring-1 ring-slate-200"
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- member-supplied URL
        <img
          src={photo}
          alt={name}
          referrerPolicy="no-referrer"
          className="aspect-[4/3.6] w-full object-cover"
        />
      ) : (
        <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-orange-400 via-rose-500 to-fuchsia-600 text-8xl font-black text-white">
          {name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="px-6 pb-6 pt-5">
        <h2 className="text-3xl font-bold leading-tight text-slate-900">
          {name}
        </h2>
        {title ? (
          <p className="mt-1 text-lg font-semibold text-slate-800">{title}</p>
        ) : null}
        <ul className="mt-5 space-y-3">
          {rows.map((row) => (
            <li key={row.key}>
              <a
                href={preview ? undefined : row.href}
                target={row.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer nofollow"
                className="flex items-center gap-4 rounded-2xl py-1 hover:bg-slate-50"
              >
                <span
                  aria-hidden
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e5675f] text-lg font-bold leading-none text-white"
                >
                  <RowIcon icon={row.icon} />
                </span>
                <span className="min-w-0">
                  <span className="block break-words text-base font-semibold text-slate-900">
                    {row.text}
                  </span>
                  <span className="block text-sm text-slate-500">
                    {row.sub}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {saveHref || whatsapp ? (
          <div
            className={`${preview ? "" : "sticky bottom-4"} mt-6 flex justify-center gap-3`}
          >
            {whatsapp ? (
              <a
                href={preview ? undefined : whatsapp.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#25D366] px-3 py-3.5 text-base font-bold text-white shadow-lg ring-8 ring-[#25D366]/15 hover:brightness-95"
              >
                <RowIcon icon="chat" />
                WhatsApp
              </a>
            ) : null}
            {saveHref ? (
              <a
                href={preview ? undefined : saveHref}
                className={`${whatsapp ? "flex-1 px-3 text-base" : "px-10 text-xl"} whitespace-nowrap rounded-full bg-[#e5675f] py-3.5 text-center font-bold text-white shadow-lg ring-8 ring-[#e5675f]/15 hover:brightness-95`}
              >
                Save contact
              </a>
            ) : null}
          </div>
        ) : null}
        {preview ? null : (
          <p className="mt-4 text-center text-xs text-slate-500">
            Full GoDesi profile below ↓
          </p>
        )}
      </div>
    </section>
  );
}
