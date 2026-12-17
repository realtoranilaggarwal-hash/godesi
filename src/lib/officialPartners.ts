export const OFFICIAL_PHOTOGRAPHER = {
  slug: "ds-photography-videography-clifton",
  name: "DS Photography & Videography",
  title: "Official Photographer of GoDesi.com",
  shortCredit: "DS Photography",
  href: "/business/ds-photography-videography-clifton",
} as const;

export function isOfficialPhotographer(slug: string | null | undefined): boolean {
  return Boolean(slug && slug.toLowerCase() === OFFICIAL_PHOTOGRAPHER.slug);
}
