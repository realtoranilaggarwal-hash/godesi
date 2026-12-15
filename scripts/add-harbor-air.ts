import { randomBytes } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { canonicalEmail } from "../src/lib/signupGuard";
import { ensureUsername } from "../src/lib/profiles";

/**
 * Harbor Air LLC (Laurence Harbor, NJ) featured Premium business card +
 * owner Roman Plaksiy's featured PROFESSIONAL card, plus the 100%-off
 * single-use PLAN coupon code AVANEL. Re-runnable.
 *
 *   npx tsx scripts/add-harbor-air.ts
 */
const db = new PrismaClient();

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://godesi.com").replace(
  /\/$/,
  "",
);

const BUSINESS_SLUG = "harbor-air-laurence-harbor";
const PERSONAL_SLUG = "roman-plaksiy";
const EMAIL = "harborairllc@yahoo.com";
const PERSONAL_EMAIL = "harborairllc+roman@yahoo.com";
const PHONE = "+1 (732) 589-4353";
const WEBSITE = "https://www.hvacharbor.com";
const COUPON_CODE = "AVANEL";

function oneYearFromNow() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

const businessDescription = [
  "Harbor Air LLC is a family-owned, licensed New Jersey HVAC company led by owner Roman Plaksiy (see /business/roman-plaksiy), serving homeowners across New Jersey for more than 10 years.",
  "",
  "Our licensed technicians design, install, replace, repair, and maintain residential heating and cooling systems — completing over 200 air conditioner and gas furnace replacements each year along with seasonal maintenance and repair calls.",
  "",
  "Services:",
  "• Air conditioner and heating system installation, replacement, and repair",
  "• Gas furnaces, heat pumps, and full climate-control setups",
  "• In-depth HVAC diagnostics, leak and fault detection, airflow balancing, and system tuning",
  "• Scheduled seasonal HVAC maintenance (checkups, cleaning, and filter replacements)",
  "• Whole-home air humidifier selection and installation",
  "",
  "Brands & Warranties: Installs and services trusted equipment including Lennox and Trane. Backed by a 10-year warranty on equipment and parts and a 1-year warranty on labor, with clear fixed-price written estimates and payment upon job completion.",
  "",
  "Service Areas: Serving all of New Jersey, including Laurence Harbor, Sayreville, Old Bridge, East Brunswick, Marlboro Township, Manalapan Township, Holmdel, Hazlet, Middletown Township, Red Bank, Perth Amboy, Woodbridge Township, Edison, and Rahway.",
  "",
  "Contact Roman Plaksiy at (732) 589-4353 or harborairllc@yahoo.com · https://www.hvacharbor.com",
].join("\n");

const personalDescription = [
  "Owner of Harbor Air LLC — see /business/harbor-air-laurence-harbor.",
  "",
  "Roman Plaksiy is a licensed New Jersey HVAC professional with over 10 years of hands-on experience in residential heating and cooling. Operating directly with homeowners without sales intermediaries, he oversees AC and gas furnace replacements, heat pump service, whole-home humidifier installations, diagnostics, and seasonal maintenance across Laurence Harbor, Old Bridge, Sayreville, East Brunswick, Edison, Woodbridge, Marlboro, Manalapan, Holmdel, Hazlet, Middletown, Red Bank, Perth Amboy, and Rahway.",
  "",
  "Call or WhatsApp (732) 589-4353 · harborairllc@yahoo.com · https://www.hvacharbor.com",
].join("\n");

async function upsertUser({
  name,
  email,
  emailCanonicalValue,
  slug,
  until,
}: {
  name: string;
  email: string;
  emailCanonicalValue: string;
  slug: string;
  until: Date;
}) {
  const existing = await db.user.findFirst({
    where: {
      OR: [{ email }, { emailCanonical: emailCanonicalValue }],
    },
  });
  const plan = { plan: "PREMIUM" as const, planExpiresAt: until };
  if (existing) {
    const ownsCard = await db.business.findFirst({
      where: { slug, ownerId: existing.id },
    });
    if (!existing.emailVerifiedAt && existing.role !== "ADMIN" && !ownsCard) {
      throw new Error(
        `${email} is registered but not verified (${existing.id}); verify it first`,
      );
    }
    const updated = await db.user.update({
      where: { id: existing.id },
      data: plan,
    });
    await ensureUsername(updated.id);
    return updated;
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      emailCanonical: emailCanonicalValue,
      role: "BUSINESS",
      emailVerifiedAt: new Date(),
      passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
      offerPhone: PHONE,
      ...plan,
    },
  });
  await ensureUsername(user.id);
  return user;
}

async function upsertCard(
  slug: string,
  ownerId: string,
  ownerEmail: string,
  data: Omit<Prisma.BusinessUncheckedCreateInput, "slug">,
) {
  const bySlug = await db.business.findUnique({ where: { slug } });
  if (bySlug?.ownerId && bySlug.ownerId !== ownerId) {
    throw new Error(`${slug} is owned by another account (${bySlug.ownerId})`);
  }
  const mine = await db.business.findUnique({ where: { ownerId } });
  if (bySlug && mine && bySlug.id !== mine.id) {
    throw new Error(`${ownerEmail} already owns /business/${mine.slug}`);
  }
  const existing = bySlug ?? mine;
  return existing
    ? db.business.update({ where: { id: existing.id }, data })
    : db.business.create({ data: { slug, ...data } });
}

async function main() {
  const until = oneYearFromNow();

  const businessOwner = await upsertUser({
    name: "Roman Plaksiy",
    email: EMAIL,
    emailCanonicalValue: canonicalEmail(EMAIL),
    slug: BUSINESS_SLUG,
    until,
  });

  const businessCard = await upsertCard(
    BUSINESS_SLUG,
    businessOwner.id,
    EMAIL,
    {
      name: "Harbor Air LLC",
      profileType: "BUSINESS" as const,
      category: "AC Repair & Service",
      categorySlug: "home-services",
      subcategorySlug: "home-services-ac-repair-and-service",
      city: "Laurence Harbor",
      state: "NJ",
      country: "USA",
      address: "Laurence Harbor, NJ 08879",
      description: businessDescription,
      seoTitle:
        "Harbor Air LLC — Licensed HVAC, Heating & AC Repair in Laurence Harbor, NJ | GoDesi",
      seoDescription:
        "Family-owned, licensed NJ HVAC company led by Roman Plaksiy. AC & gas furnace installation, repair, maintenance, heat pumps and humidifiers across NJ. Call (732) 589-4353.",
      websiteUrl: WEBSITE,
      phone: PHONE,
      whatsappNumber: PHONE,
      publicEmail: EMAIL,
      specialties: [
        "Heating Repair",
        "AC Installation & Repair",
        "Gas Furnace Replacement",
        "Heat Pump Service",
        "HVAC Maintenance",
        "Air Humidifier Installation",
        "HVAC Diagnostics & Tuning",
      ],
      featuredSpecialty: "AC Installation & Repair",
      yearsExperience: 10,
      status: "APPROVED" as const,
      featured: true,
      featuredUntil: until,
      ownerId: businessOwner.id,
    },
  );
  console.log(`business card: ${SITE}/business/${businessCard.slug}`);

  // Each user owns at most one Business card; keep canonical distinct from EMAIL
  // so password/claim lookups on harborairllc@yahoo.com always resolve to the main account.
  const personalOwner = await upsertUser({
    name: "Roman Plaksiy",
    email: PERSONAL_EMAIL,
    emailCanonicalValue: PERSONAL_EMAIL,
    slug: PERSONAL_SLUG,
    until,
  });

  const personalCard = await upsertCard(
    PERSONAL_SLUG,
    personalOwner.id,
    PERSONAL_EMAIL,
    {
      name: "Roman Plaksiy",
      profileType: "PROFESSIONAL" as const,
      category: "AC Repair & Service",
      categorySlug: "home-services",
      subcategorySlug: "home-services-ac-repair-and-service",
      city: "Laurence Harbor",
      state: "NJ",
      country: "USA",
      address: "Laurence Harbor, NJ 08879",
      description: personalDescription,
      seoTitle:
        "Roman Plaksiy — Owner of Harbor Air LLC, Licensed HVAC Professional in NJ | GoDesi",
      seoDescription:
        "Roman Plaksiy, owner of Harbor Air LLC in Laurence Harbor, NJ. Licensed HVAC installation, AC & heating repair, gas furnaces, heat pumps and maintenance. Call (732) 589-4353.",
      websiteUrl: WEBSITE,
      phone: PHONE,
      whatsappNumber: PHONE,
      publicEmail: EMAIL,
      specialties: [
        "Heating Repair",
        "AC Installation & Repair",
        "Gas Furnace Replacement",
        "Heat Pump Service",
        "HVAC Maintenance",
        "HVAC Diagnostics & Tuning",
      ],
      featuredSpecialty: "AC Installation & Repair",
      yearsExperience: 10,
      status: "APPROVED" as const,
      featured: true,
      featuredUntil: until,
      ownerId: personalOwner.id,
    },
  );
  console.log(`personal card: ${SITE}/business/${personalCard.slug}`);

  const coupon = await db.coupon.upsert({
    where: { code: COUPON_CODE },
    update: {
      scope: "PLAN",
      discountKind: "PERCENT",
      amount: 100,
      active: true,
      maxRedemptions: 1,
      sentToName: "Roman Plaksiy — Harbor Air LLC",
      sentToEmail: EMAIL,
    },
    create: {
      code: COUPON_CODE,
      scope: "PLAN",
      discountKind: "PERCENT",
      amount: 100,
      active: true,
      maxRedemptions: 1,
      sentToName: "Roman Plaksiy — Harbor Air LLC",
      sentToEmail: EMAIL,
    },
  });
  console.log(
    `coupon: ${coupon.code} (scope=${coupon.scope}, ${coupon.amount}% ${coupon.discountKind}, active=${coupon.active}, maxRedemptions=${coupon.maxRedemptions})`,
  );
}

main().finally(() => db.$disconnect());
