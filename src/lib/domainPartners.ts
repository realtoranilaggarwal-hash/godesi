export const DOMAIN_CATEGORY = "buy-sell-domains-and-websites";

export const SEDO_CAMPAIGN_ID = "22461";

export type DomainPartner = {
  name: string;
  href: string;
  pitch: string;
};

/** Domain marketplaces that pay Godesi a referral when a member sells there. */
export const DOMAIN_PARTNERS: DomainPartner[] = [
  {
    name: "Sedo",
    href: `https://sedo.com/us/sell-domains/?campaignId=${SEDO_CAMPAIGN_ID}`,
    pitch:
      "The largest domain marketplace: list for free, buyers worldwide, escrow-protected payment.",
  },
  {
    name: "Atom",
    href: "https://www.atom.com/rm/fmShafU7vz",
    pitch:
      "Brandable domain marketplace, plus free tools: business name generator, AI naming, logo maker and brand builder.",
  },
];
