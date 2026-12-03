import { EVENT_CATEGORIES } from "@/lib/eventCategories";

/**
 * GoDesi Money, Home & Life Academy: free 5–7 PM workshops at the Vylla office,
 * one theme per weekday. Each week's session is its own Event row (slug
 * `academy-<series>-<yyyy-mm-dd>`) so seats, registrations and food counts are
 * per date; scripts/academy-publish.ts starts the series and the academy cron
 * keeps them filled a few weeks ahead.
 */
export const ACADEMY = {
  name: "GoDesi Money, Home & Life Academy",
  tagline: "Learn Something Today. Protect Your Tomorrow. Build Your Future.",
  path: "/academy",
  timeZone: "America/New_York",
  startHour: 17,
  endHour: 19,
  /** Seats in the Vylla office. */
  seats: 12,
  venue: "Vylla office",
  address: "1 Austin Ave, Suite C, Iselin, NJ 08830" as string | null,
  city: "Iselin",
  state: "NJ",
  country: "US",
  minAge: 8,
  weeksAhead: 4,
  tag: "godesi-academy",
} as const;

const ACADEMY_CATEGORY_SLUGS = [
  "life-insurance-protection",
  "mortgage-loan-education",
  "foreclosure-prevention",
  "real-estate-investment",
  "retirement-wealth",
  "business-networking",
  "credit-financial-literacy",
];

/** The seven Academy categories, as listed in lib/eventCategories. */
export const ACADEMY_CATEGORIES = EVENT_CATEGORIES.filter((option) =>
  ACADEMY_CATEGORY_SLUGS.includes(option.slug),
);

/** Anil's GoDesi accounts that host Academy sessions. */
export const ACADEMY_HOSTS = {
  realEstate: "cmu0afi8b00004h29xq792q79", // Anil Aggarwal-Vylla (Anil Sells NJ)
  mortgage: "cmsjzvmap0001dtlto806s575", // Anil Aggarwal Do Mortgage (Refi Your Loans)
  insurance: "cms6n20v70003traagjtv9hq6", // Future Finance Planning
} as const;

export const ACADEMY_ORGANIZER_IDS: string[] = Object.values(ACADEMY_HOSTS);

export type AcademySeries = {
  key: string;
  organizerId: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  dayName: string;
  title: string;
  categories: string[];
  color: string;
  blurb: string;
  topics: string[];
};

export const ACADEMY_SERIES: AcademySeries[] = [
  {
    key: "money-matters-monday",
    organizerId: ACADEMY_HOSTS.insurance,
    weekday: 1,
    dayName: "Monday",
    title: "Money Matters Monday",
    categories: ["credit-financial-literacy", "life-insurance-protection"],
    color: "#0d9488",
    blurb: "Start the week with money basics every family should know: budgeting, credit and protecting the people who depend on you.",
    topics: ["Budgeting and saving habits", "How credit scores work", "Life insurance basics: term vs permanent", "Open Q&A"],
  },
  {
    key: "mortgage-tuesday",
    organizerId: ACADEMY_HOSTS.mortgage,
    weekday: 2,
    dayName: "Tuesday",
    title: "Mortgage Tuesday",
    categories: ["mortgage-loan-education"],
    color: "#2563eb",
    blurb: "Understand how home loans work before you shop: pre-approval, down payments, rates, closing costs and refinancing.",
    topics: ["Pre-approval step by step", "Down payment and assistance programs", "Fixed vs adjustable, points and closing costs", "When refinancing can make sense"],
  },
  {
    key: "wealth-wednesday",
    organizerId: ACADEMY_HOSTS.insurance,
    weekday: 3,
    dayName: "Wednesday",
    title: "Wealth Wednesday",
    categories: ["retirement-wealth"],
    color: "#7c3aed",
    blurb: "Learn the building blocks of long-term planning: retirement accounts, saving for college and how different strategies work.",
    topics: ["401(k), IRA and Roth basics", "Saving for college", "Common retirement planning mistakes", "Questions to ask a licensed professional"],
  },
  {
    key: "homeowner-protection-thursday",
    organizerId: ACADEMY_HOSTS.mortgage,
    weekday: 4,
    dayName: "Thursday",
    title: "Homeowner Protection Thursday",
    categories: ["foreclosure-prevention", "life-insurance-protection"],
    color: "#dc2626",
    blurb: "What homeowners should know about missed payments, foreclosure timelines, available options and protecting the home.",
    topics: ["Early warning signs and talking to your servicer", "How the foreclosure process works", "Options homeowners commonly ask about", "Mortgage protection basics"],
  },
  {
    key: "financial-freedom-friday",
    organizerId: ACADEMY_HOSTS.insurance,
    weekday: 5,
    dayName: "Friday",
    title: "Financial Freedom Friday",
    categories: ["credit-financial-literacy", "retirement-wealth"],
    color: "#16a34a",
    blurb: "End the week with practical steps on debt, credit and building savings, plus a relaxed networking hour.",
    topics: ["Paying down debt: common approaches", "Building and rebuilding credit", "Emergency funds", "Networking"],
  },
  {
    key: "real-estate-saturday",
    organizerId: ACADEMY_HOSTS.realEstate,
    weekday: 6,
    dayName: "Saturday",
    title: "Real Estate Saturday",
    categories: ["real-estate-investment"],
    color: "#b45309",
    blurb: "Buying, selling and investing in New Jersey real estate explained: the process, the numbers and the questions to ask.",
    topics: ["The buying and selling process", "Rental property basics", "Reading a property's numbers", "Open Q&A"],
  },
  {
    key: "business-networking-sunday",
    organizerId: ACADEMY_HOSTS.realEstate,
    weekday: 0,
    dayName: "Sunday",
    title: "Business & Networking Sunday",
    categories: ["business-networking"],
    color: "#0369a1",
    blurb: "Meet local business owners and professionals, share what you do and learn from each other's experience.",
    topics: ["60-second introductions", "Guest talk from a local business owner", "Marketing your business on GoDesi", "Open networking"],
  },
];

export const FOOD_CHOICES = [
  { value: "veg-pizza", label: "Vegetarian pizza" },
  { value: "nonveg-pizza", label: "Non-vegetarian pizza" },
  { value: "veg-sandwich", label: "Vegetarian sandwich" },
  { value: "nonveg-sandwich", label: "Non-vegetarian sandwich" },
  { value: "samosa", label: "Indian samosas" },
  { value: "other", label: "Other dietary preference" },
] as const;

export function foodChoiceLabel(value: string | null | undefined) {
  return FOOD_CHOICES.find((choice) => choice.value === value)?.label ?? value ?? "";
}

export function isFoodChoice(value: string) {
  return FOOD_CHOICES.some((choice) => choice.value === value);
}

export const ACADEMY_AMENITIES = [
  "🍕 Complimentary snacks and food",
  "🥤 Complimentary soda and refreshments",
  "🤝 Networking opportunities",
  "🎓 Educational presentations",
  "🙋 Open question-and-answer sessions",
];

export const ACADEMY_DISCLAIMER =
  "These are free educational and networking events. They are not financial, legal, tax or investment advice, not an offer of insurance, credit or real-estate services, and no results are promised. Speak with a licensed professional about your own situation. Insurance, lending and real-estate topics are presented in line with applicable licensing and advertising rules.";

export function academySeries(key: string) {
  return ACADEMY_SERIES.find((series) => series.key === key);
}

export function academyImage(series: AcademySeries) {
  return `/images/academy/${series.key}.jpg`;
}

/** Wall-clock date in New York as yyyy-mm-dd plus its weekday. */
function nyDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ACADEMY.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { ymd: `${get("year")}-${get("month")}-${get("day")}`, weekday };
}

/** The UTC instant of a New York wall-clock time on a yyyy-mm-dd day. */
export function nyInstant(ymd: string, hour: number) {
  const guess = new Date(`${ymd}T${String(hour).padStart(2, "0")}:00:00Z`);
  const shown = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ACADEMY.timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(guess),
  );
  const diff = ((hour - shown + 36) % 24) - 12;
  return new Date(guess.getTime() + diff * 3600_000);
}

export function academySlug(series: AcademySeries, ymd: string) {
  return `academy-${series.key}-${ymd}`;
}

/** Every session date for a series from `from` through `weeks` weeks ahead. */
export function academyDates(series: AcademySeries, from: Date, weeks: number) {
  const dates: string[] = [];
  for (let offset = 0; offset < weeks * 7; offset += 1) {
    const day = nyDate(new Date(from.getTime() + offset * 86400_000));
    if (day.weekday === series.weekday) dates.push(day.ymd);
  }
  return dates;
}

export function academyDescription(series: AcademySeries) {
  return [
    `${series.title} · ${ACADEMY.name}`,
    ACADEMY.tagline,
    "",
    series.blurb,
    "",
    "What we cover:",
    ...series.topics.map((topic) => `• ${topic}`),
    "",
    "Every session includes:",
    ...ACADEMY_AMENITIES.map((item) => `• ${item.replace(/^\S+\s/, "")}`),
    "",
    `Every ${series.dayName}, 5:00–7:00 PM at the ${ACADEMY.venue}. FREE, but registration on GoDesi.com is required so we can plan seats and food.`,
    `Adults and children ${ACADEMY.minAge} and older only: children under ${ACADEMY.minAge} are not permitted.`,
    "",
    ACADEMY_DISCLAIMER,
  ].join("\n");
}

/** Row data for one session; used by the publish script and the cron. */
export function academyEventData(series: AcademySeries, ymd: string) {
  return {
    slug: academySlug(series, ymd),
    title: `${series.title} — ${ACADEMY.name}`,
    description: academyDescription(series),
    startsAt: nyInstant(ymd, ACADEMY.startHour),
    endsAt: nyInstant(ymd, ACADEMY.endHour),
    timeZone: ACADEMY.timeZone,
    venue: ACADEMY.venue,
    address: ACADEMY.address,
    city: ACADEMY.city,
    state: ACADEMY.state,
    country: ACADEMY.country,
    imageUrl: academyImage(series),
    price: 0,
    currency: "USD",
    seatsTotal: ACADEMY.seats,
    hallCapacity: ACADEMY.seats,
    status: "APPROVED" as const,
    organizerId: series.organizerId,
    genres: [...series.categories, "workshop-class", "networking"],
    eventType: "Workshop",
    frequency: "RECURRING" as const,
    recurrence: `Every ${series.dayName}, 5–7 PM`,
    tags: [ACADEMY.tag, `academy-${series.key}`, "free", "workshop", "networking"],
    features: ["Free food", "Vegetarian options", "Indoor event"],
    askFood: true,
    askQuestions: true,
    minAge: ACADEMY.minAge,
    sendReminders: true,
  };
}
