import { PrismaClient, type ProfileType } from "@prisma/client";

/**
 * Shikshayatan Cultural Center (Flushing, NY) + Vidushi Purnima A. Desai +
 * performing artists from the 38th Anniversary Shyama Shyam Sangeet Sammelan.
 * Creates/updates unclaimed (ownerId: null), APPROVED, non-featured Business
 * profiles so each organization/artist can claim and customize their page.
 * Re-runnable (upserts by slug).
 *
 *   npx tsx scripts/add-shikshayatan-artists.ts
 */
const db = new PrismaClient();
const SITE = "https://godesi.com";

type ArtistProfile = {
  slug: string;
  name: string;
  profileType: ProfileType;
  categorySlug: string;
  subcategorySlug: string;
  category: string;
  city: string;
  state: string;
  address?: string;
  phone?: string;
  publicEmail?: string;
  websiteUrl?: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  specialties: string[];
};

const PROFILES: ArtistProfile[] = [
  {
    slug: "shikshayatan-cultural-center-flushing",
    name: "Shikshayatan Cultural Center",
    profileType: "BUSINESS",
    categorySlug: "education",
    subcategorySlug: "education-music-classes",
    category: "Music Classes",
    city: "Flushing",
    state: "NY",
    address: "146-29 Hawthorn Ave, Flushing, NY 11355",
    phone: "+1 (646) 472-9255",
    publicEmail: "shikshayatanculturalcenter@gmail.com",
    websiteUrl: "https://www.shikshayatanculturalcenter1988.com",
    description: [
      "Shikshayatan Cultural Center (est. 1988, Flushing, NY) is dedicated to excellence in learning Indian art and culture and preserving the Vedic heritage of India.",
      "",
      "Programs & monthly educational and cultural events include Indian languages (Sanskrit & Hindi), philosophy, music (vocal, harmonium, tabla, keyboard, violin, sitar, flute, sarod, veena, guitar) and dance (classical, divine & folk) workshops, exhibitions, monthly concerts, and competitions.",
      "",
      "Mailing address: 146-29 Hawthorn Ave, Flushing, NY 11355. Contact Purnima A. Desai at (646) 472-9255 or shikshayatanculturalcenter@gmail.com.",
    ].join("\n"),
    seoTitle:
      "Shikshayatan Cultural Center — Indian Music, Dance & Sanskrit Classes in Flushing, NY",
    seoDescription:
      "Indian art, music (vocal, tabla, harmonium, sitar, sarod, flute), classical & folk dance, Sanskrit, Hindi, philosophy workshops and monthly concerts in Flushing, NY. Call (646) 472-9255.",
    specialties: [
      "Vocal Music",
      "Harmonium & Tabla",
      "Sitar, Flute & Sarod",
      "Classical & Folk Dance",
      "Sanskrit & Hindi",
      "Monthly Concerts & Workshops",
    ],
  },
  {
    slug: "purnima-a-desai-flushing",
    name: "Purnima A. Desai",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-singers",
    category: "Singers",
    city: "Flushing",
    state: "NY",
    phone: "+1 (646) 472-9255",
    publicEmail: "shikshayatanculturalcenter@gmail.com",
    websiteUrl: "https://www.shikshayatanculturalcenter1988.com",
    description: [
      "Vidushi Purnima A. Desai is the Founder & President of Shikshayatan Cultural Center in Flushing, NY, and an Indian classical vocalist dedicated to preserving Vedic heritage and Indian performing arts.",
      "",
      "Host and featured vocalist for Shikshayatan's monthly concerts and the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan.",
    ].join("\n"),
    seoTitle: "Purnima A. Desai — Indian Classical Vocalist in Flushing, NY | GoDesi",
    seoDescription:
      "Vidushi Purnima A. Desai, Founder & President of Shikshayatan Cultural Center in Flushing, NY, and Indian classical vocalist. Contact (646) 472-9255.",
    specialties: ["Indian Classical Vocal", "Devotional & Bhajans", "Cultural Concerts"],
  },
  {
    slug: "rosy-dutta-pandit",
    name: "Rosy Dutta Pandit",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-singers",
    category: "Singers",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical and semi-classical vocalist. Featured vocal artist at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Rosy Dutta Pandit — Indian Classical Vocalist | GoDesi",
    seoDescription:
      "Rosy Dutta Pandit, Indian classical vocalist featured at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    specialties: ["Indian Classical Vocal", "Sugam Sangeet", "Live Concerts"],
  },
  {
    slug: "sanchari-bhattacharyya",
    name: "Sanchari Bhattacharyya",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-singers",
    category: "Singers",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical and semi-classical vocalist. Featured vocal artist at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Sanchari Bhattacharyya — Indian Classical Vocalist | GoDesi",
    seoDescription:
      "Sanchari Bhattacharyya, Indian classical vocalist featured at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    specialties: ["Indian Classical Vocal", "Sugam Sangeet", "Live Concerts"],
  },
  {
    slug: "satyaki-dutta",
    name: "Satyaki Dutta",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-anchors-and-artists",
    category: "Anchors & Artists",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical sarod artist. Performed at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Satyaki Dutta — Sarod Artist | GoDesi",
    seoDescription:
      "Satyaki Dutta, Indian classical sarod artist who performed at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Sarod", "Indian Classical Instrumental", "Live Concerts"],
  },
  {
    slug: "rajendra-persaud",
    name: "Rajendra Persaud",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-anchors-and-artists",
    category: "Anchors & Artists",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical tabla artist. Performed at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Rajendra Persaud — Tabla Artist | GoDesi",
    seoDescription:
      "Rajendra Persaud, Indian classical tabla artist who performed at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Tabla", "Indian Classical Percussion", "Live Accompaniment"],
  },
  {
    slug: "ravi-misra",
    name: "Ravi Misra",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-anchors-and-artists",
    category: "Anchors & Artists",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical harmonium artist. Performed at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Ravi Misra — Harmonium Artist | GoDesi",
    seoDescription:
      "Ravi Misra, Indian classical harmonium artist who performed at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Harmonium", "Indian Classical Instrumental", "Live Accompaniment"],
  },
  {
    slug: "azam-ali-khan-tabla",
    name: "Azam Ali Khan",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-anchors-and-artists",
    category: "Anchors & Artists",
    city: "Flushing",
    state: "NY",
    description:
      "Indian classical tabla artist. Performed at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Azam Ali Khan — Tabla Artist | GoDesi",
    seoDescription:
      "Azam Ali Khan, Indian classical tabla artist who performed at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Tabla", "Indian Classical Percussion", "Live Accompaniment"],
  },
  {
    slug: "suresh-ketwaroe",
    name: "Suresh Ketwaroe",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-singers",
    category: "Singers",
    city: "Flushing",
    state: "NY",
    description:
      "Popular vocalist and guitarist. Featured artist at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Suresh Ketwaroe — Vocalist & Guitarist | GoDesi",
    seoDescription:
      "Suresh Ketwaroe, popular vocalist and guitarist featured at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Vocalist", "Guitarist", "Live Concerts"],
  },
  {
    slug: "manik-malhotra-saregama-desi-beats",
    name: "Manik Malhotra",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-live-bands",
    category: "Live Bands",
    city: "Flushing",
    state: "NY",
    description:
      "Manik Malhotra of Saregama Desi Beats — live music and entertainment. Performed at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Manik Malhotra — Saregama Desi Beats | GoDesi",
    seoDescription:
      "Manik Malhotra (Saregama Desi Beats), featured performer at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Saregama Desi Beats", "Live Music", "Cultural Events"],
  },
  {
    slug: "scholar-narinder-kapoor-ji",
    name: "Scholar Narinder Kapoor Ji",
    profileType: "PROFESSIONAL",
    categorySlug: "events-wedding",
    subcategorySlug: "events-wedding-anchors-and-artists",
    category: "Anchors & Artists",
    city: "Flushing",
    state: "NY",
    description:
      "Srimad Bhagvad Geeta scholar and speaker. Featured for Srimad Bhagvad Geeta recitation and discourse at the Shikshayatan Cultural Center 38th Anniversary — Shyama Shyam Sangeet Sammelan in Flushing, NY.",
    seoTitle: "Scholar Narinder Kapoor Ji — Srimad Bhagvad Geeta Scholar | GoDesi",
    seoDescription:
      "Scholar Narinder Kapoor Ji, Srimad Bhagvad Geeta scholar featured at the Shikshayatan Cultural Center 38th Anniversary in Flushing, NY.",
    specialties: ["Srimad Bhagvad Geeta", "Vedic Philosophy", "Spiritual Discourse"],
  },
];

async function main() {
  const results: Array<{ name: string; slug: string; url: string; action: string }> = [];

  for (const item of PROFILES) {
    const data = {
      name: item.name,
      profileType: item.profileType,
      category: item.category,
      categorySlug: item.categorySlug,
      subcategorySlug: item.subcategorySlug,
      city: item.city,
      state: item.state,
      country: "USA",
      address: item.address ?? null,
      phone: item.phone ?? null,
      publicEmail: item.publicEmail ?? null,
      websiteUrl: item.websiteUrl ?? null,
      description: item.description,
      seoTitle: item.seoTitle,
      seoDescription: item.seoDescription,
      specialties: item.specialties,
      status: "APPROVED" as const,
      featured: false,
    };

    const existing = await db.business.findFirst({
      where: {
        OR: [{ slug: item.slug }, { previousSlugs: { has: item.slug } }],
      },
      select: { id: true, slug: true, ownerId: true },
    });

    if (existing) {
      if (existing.ownerId) {
        results.push({
          name: item.name,
          slug: existing.slug,
          url: `${SITE}/business/${existing.slug}`,
          action: "skipped",
        });
        continue;
      }
      await db.business.update({ where: { id: existing.id }, data });
      results.push({
        name: item.name,
        slug: existing.slug,
        url: `${SITE}/business/${existing.slug}`,
        action: "updated",
      });
    } else {
      await db.business.create({
        data: { slug: item.slug, ...data },
      });
      results.push({
        name: item.name,
        slug: item.slug,
        url: `${SITE}/business/${item.slug}`,
        action: "created",
      });
    }
  }

  for (const row of results) {
    console.log(`${row.action.padEnd(7)} ${row.name} -> ${row.url}`);
  }
}

main().finally(() => db.$disconnect());
