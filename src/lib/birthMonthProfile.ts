import { SIGN_EMOJI, SIGN_SLUGS } from "@/lib/horoscope";

export const BIRTH_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export type BirthMonth = (typeof BIRTH_MONTHS)[number];

export type BirthMonthTrait = {
  month: BirthMonth;
  /** Index into RASHIS / SIGN_SLUGS (0 = Aries ... 11 = Pisces). */
  signIndex: number;
  signName: string;
  emoji: string;
  signSlug: string;
  natureTitle: string;
  natureSummary: string;
  didYouKnow: string;
};

const MONTH_DATA: Record<
  BirthMonth,
  {
    signIndex: number;
    signName: string;
    natureTitle: string;
    natureSummary: string;
    didYouKnow: string;
  }
> = {
  January: {
    signIndex: 9,
    signName: "Capricorn",
    natureTitle: "Ambitious, steady & dependable leader",
    natureSummary:
      "January-born people are natural builders with quiet determination. Friends and family lean on them because they keep their word and turn big plans into real results.",
    didYouKnow:
      "January-born members are known for steady leadership, strong family loyalty, and turning long-term goals into reality.",
  },
  February: {
    signIndex: 10,
    signName: "Aquarius",
    natureTitle: "Original thinker & warm community builder",
    natureSummary:
      "February-born people blend independent ideas with genuine kindness. They spot creative solutions early and bring people together around meaningful causes.",
    didYouKnow:
      "February-born members are celebrated for fresh ideas, calm originality, and deep loyalty to their circle.",
  },
  March: {
    signIndex: 11,
    signName: "Pisces",
    natureTitle: "Empathetic, imaginative & generous",
    natureSummary:
      "March-born people have strong intuition and a big heart. They listen closely, remember the small details that matter, and bring warmth into every room.",
    didYouKnow:
      "March-born members are known for sharp intuition, creative energy, and making everyone around them feel welcome.",
  },
  April: {
    signIndex: 0,
    signName: "Aries",
    natureTitle: "Bold, energetic & action-oriented",
    natureSummary:
      "April-born people love momentum and aren't afraid to go first. Their enthusiasm is contagious and they rally teams to get things done fast.",
    didYouKnow:
      "April-born members bring fearless momentum — they are the first to step up when a bold move is needed.",
  },
  May: {
    signIndex: 1,
    signName: "Taurus",
    natureTitle: "Grounded, loyal & appreciative of quality",
    natureSummary:
      "May-born people value trust, craftsmanship, and lasting relationships. Once they commit to a person or project, they see it through with patience and grace.",
    didYouKnow:
      "May-born members are prized for rock-solid reliability, refined taste, and unwavering loyalty.",
  },
  June: {
    signIndex: 2,
    signName: "Gemini",
    natureTitle: "Curious, articulate & quick-witted",
    natureSummary:
      "June-born people are natural connectors and storytellers. They adapt quickly, spark great conversations, and bridge different worlds with ease.",
    didYouKnow:
      "June-born members are natural connectors — curious minds who turn introductions into lasting friendships.",
  },
  July: {
    signIndex: 3,
    signName: "Cancer",
    natureTitle: "Caring, protective & deeply intuitive",
    natureSummary:
      "July-born people put heart and heritage first. They create welcoming spaces, fiercely support their loved ones, and read people's needs before a word is spoken.",
    didYouKnow:
      "July-born members are the heart of their community — deeply caring, protective, and fiercely devoted to family.",
  },
  August: {
    signIndex: 4,
    signName: "Leo",
    natureTitle: "Confident, generous & natural host",
    natureSummary:
      "August-born people light up gatherings with warmth and pride. They celebrate others' wins generously and lead from the front with optimism.",
    didYouKnow:
      "August-born members carry natural charisma, big-hearted generosity, and a gift for lifting everyone's spirits.",
  },
  September: {
    signIndex: 5,
    signName: "Virgo",
    natureTitle: "Thoughtful, sharp & detail-driven",
    natureSummary:
      "September-born people notice what others miss and quietly elevate every project they touch. Practical wisdom and sincere helpfulness are their trademarks.",
    didYouKnow:
      "September-born members are the trusted problem-solvers people call when precision and thoughtful advice matter most.",
  },
  October: {
    signIndex: 6,
    signName: "Libra",
    natureTitle: "Diplomatic, charming & fair-minded",
    natureSummary:
      "October-born people bring balance, grace, and genuine warmth to every partnership. They see every side of a situation and build win-win relationships.",
    didYouKnow:
      "October-born members are admired for natural diplomacy, warm charm, and bringing harmony to any room.",
  },
  November: {
    signIndex: 7,
    signName: "Scorpio",
    natureTitle: "Focused, resilient & deeply loyal",
    natureSummary:
      "November-born people bring intensity, courage, and unshakable focus. They think deeply, protect their inner circle, and bounce back stronger from every challenge.",
    didYouKnow:
      "November-born members are known for quiet resilience, sharp focus, and fierce devotion to the people they trust.",
  },
  December: {
    signIndex: 8,
    signName: "Sagittarius",
    natureTitle: "Optimistic, adventurous & big-picture thinker",
    natureSummary:
      "December-born people love learning, travel, and bold horizons. Their upbeat spirit and honest perspective inspire people around them to dream bigger.",
    didYouKnow:
      "December-born members bring infectious optimism, big-picture vision, and a love for bringing people together.",
  },
};

const LETTER_VIBES: Record<string, string> = {
  A: "Names starting with A are associated with initiative, ambition, and natural leadership.",
  B: "Names starting with B are known for warmth, hospitality, and strong community bonds.",
  C: "Names starting with C carry creative energy, clear expression, and social grace.",
  D: "Names starting with D reflect determination, discipline, and dependable follow-through.",
  E: "Names starting with E are linked with curiosity, energy, and an open-minded spirit.",
  F: "Names starting with F symbolize loyalty, family devotion, and a caring heart.",
  G: "Names starting with G stand for wisdom, sharp insight, and quiet strength.",
  H: "Names starting with H reflect vision, business acumen, and generous hospitality.",
  I: "Names starting with I are associated with inspiration, empathy, and artistic flair.",
  J: "Names starting with J carry optimism, fairness, and upbeat energy.",
  K: "Names starting with K are linked with intuition, resilience, and bold ambition.",
  L: "Names starting with L symbolize warmth, clear communication, and natural charm.",
  M: "Names starting with M reflect hard work, loyalty, and steady achievement.",
  N: "Names starting with N carry imagination, adaptability, and friendly curiosity.",
  O: "Names starting with O stand for responsibility, wisdom, and steadfast character.",
  P: "Names starting with P are associated with deep thinking, poise, and leadership.",
  Q: "Names starting with Q reflect originality, quiet confidence, and sharp focus.",
  R: "Names starting with R carry drive, compassion, and a strong sense of purpose.",
  S: "Names starting with S are known for charisma, resourcefulness, and big-hearted energy.",
  T: "Names starting with T symbolize teamwork, diplomacy, and steady growth.",
  U: "Names starting with U reflect generosity, intuition, and creative flair.",
  V: "Names starting with V stand for vision, vitality, and turning big ideas into reality.",
  W: "Names starting with W carry versatility, charm, and an adventurous spirit.",
  X: "Names starting with X symbolize originality, energy, and fearless curiosity.",
  Y: "Names starting with Y reflect independence, insight, and calm wisdom.",
  Z: "Names starting with Z carry optimism, passion, and strong determination.",
};

export function normalizeBirthMonth(raw: unknown): BirthMonth | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toLowerCase();
  return (
    BIRTH_MONTHS.find((month) => month.toLowerCase() === trimmed) ?? null
  );
}

export function birthMonthTrait(month: BirthMonth): BirthMonthTrait {
  const data = MONTH_DATA[month];
  return {
    month,
    signIndex: data.signIndex,
    signName: data.signName,
    emoji: SIGN_EMOJI[data.signIndex],
    signSlug: SIGN_SLUGS[data.signIndex],
    natureTitle: data.natureTitle,
    natureSummary: data.natureSummary,
    didYouKnow: data.didYouKnow,
  };
}

export function extractBirthMonth(profileFacts: unknown): BirthMonth | null {
  if (!profileFacts || typeof profileFacts !== "object") return null;
  return normalizeBirthMonth((profileFacts as Record<string, unknown>).birthMonth);
}

export function extractGooglePhotosUrl(profileFacts: unknown): string | null {
  if (!profileFacts || typeof profileFacts !== "object") return null;
  const raw = (profileFacts as Record<string, unknown>).googlePhotosUrl;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function didYouKnowForProfile(
  name: string,
  birthMonth: BirthMonth | null,
): string {
  if (birthMonth) {
    return birthMonthTrait(birthMonth).didYouKnow;
  }
  const firstLetter = name.trim().charAt(0).toUpperCase();
  return (
    LETTER_VIBES[firstLetter] ??
    "Every GoDesi member builds connections across businesses, events, and community worldwide."
  );
}
