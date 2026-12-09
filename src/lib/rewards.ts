import type { Plan, PointsReason } from "@prisma/client";

/** Wheel prizes and prediction payouts are fixed by the games' own rules,
 * not the admin points table. */
export type EarnReason = Exclude<
  PointsReason,
  | "REDEMPTION"
  | "ADJUSTMENT"
  | "DAILY_SPIN"
  | "SCRATCH_WIN"
  | "PREDICT_WIN"
  | "PREDICT_LOSS"
  | "PROMO_CODE"
  | "REFERRAL_TIER2"
>;

/** What members see points called everywhere on the site. */
export const COIN_NAME = "GoDesi Coins";

/** "1 GoDesi Coin" / "200 GoDesi Coins". */
export function coins(amount: number) {
  return `${amount.toLocaleString("en-US")} GoDesi Coin${Math.abs(amount) === 1 ? "" : "s"}`;
}

/** Published reward table — admins can override any value in `RewardSetting`. */
export const POINTS: Record<EarnReason, number> = {
  REFERRAL_SIGNUP: 5,
  PROFILE_CREATED: 20,
  PAID_UPGRADE: 100,
  LISTING_POSTED: 2,
  REVIEW_POSTED: 1,
  /// One point per US dollar, so the value comes from the payment itself.
  PAYMENT_SPEND: 0,
  REFERRAL_PROFILE: 20,
  REFERRAL_UPGRADE: 100,
  REFERRAL_LISTING: 15,
  NEWS_PUBLISHED: 10,
  NEWS_UPVOTED: 5,
  NEWS_FEATURED: 25,
  JOURNALIST_LEVEL: 50,
  FOUNDING_MEMBER: 50,
  /// Paid as a copy of whatever the member just earned, so it has no fixed value.
  FOUNDING_BONUS: 0,
  OFFER_PICK: 5,
  DAILY_POLL: 5,
};

export const REASON_LABELS: Record<PointsReason, string> = {
  REFERRAL_SIGNUP: "A friend signed up with your link",
  PROFILE_CREATED: "You completed your business profile",
  PAID_UPGRADE: "You upgraded to a paid plan",
  DAILY_SPIN: "Daily spin of the GoDesi wheel",
  SCRATCH_WIN: "Won on a scratch card",
  LISTING_POSTED: "You posted a listing or event",
  REFERRAL_PROFILE: "Your referral completed their profile",
  REFERRAL_UPGRADE: "Your referral upgraded to a paid plan",
  REFERRAL_LISTING: "Your referral posted a listing or event",
  NEWS_PUBLISHED: "Your news story was approved",
  NEWS_UPVOTED: "Your news story is popular with members",
  NEWS_FEATURED: "Your story was picked as important news",
  JOURNALIST_LEVEL: "You reached a new local journalist level",
  FOUNDING_MEMBER: "Welcome, founding member 🏅",
  FOUNDING_BONUS: "Founding member bonus — double points 🏅",
  REVIEW_POSTED: "You reviewed a business",
  PAYMENT_SPEND: "Points for money spent with Godesi",
  OFFER_PICK: "You ticked member-benefit topics",
  DAILY_POLL: "You voted in today's question 🗳️",
  PREDICT_WIN: "You called the market right 🎯",
  PREDICT_LOSS: "Wrong call in the daily prediction",
  PROMO_CODE: "Bonus from a promo code 🎬",
  REFERRAL_TIER2: "A friend of your friend joined or earned (tier 2)",
  REDEMPTION: "Coins redeemed",
  ADJUSTMENT: "Adjusted by the Godesi team",
};

export const REWARDS = [
  {
    key: "banner",
    label: "300 × 250 sidebar banner for a month",
    points: 500,
    auto: true,
  },
  {
    key: "featured-listing",
    label: "Featured listing for 30 days",
    points: 300,
    auto: true,
  },
  {
    key: "promote-event",
    label: "Promote an event on the homepage",
    points: 250,
    auto: false,
  },
  {
    key: "pro-month",
    label: "One month of Pro membership",
    points: 400,
    auto: true,
  },
  {
    key: "connect-promo",
    label: "Your Connect meet-up sent to members in the weekly email",
    points: 200,
    auto: false,
  },
  {
    key: "elite-review",
    label: "GoDesi Elite review and interview fee covered",
    points: 2500,
    auto: false,
  },
] as const;

/** Points it costs to unlock one requirement's contact details. */
export const UNLOCK_LEAD_POINTS = 60;

/**
 * One point per US dollar spent. Amounts arrive in the payment currency's minor
 * unit, so they are converted through the live rate table first.
 */

/**
 * Debits points for something bought with them. Returns null when the member
 * cannot afford it, or when this exact purchase was already paid for.
 */

/**
 * How much a member has given the community, as a 0–100 bar. 1000 lifetime
 * points is a full bar, which keeps early contributors visibly moving.
 */

export function contributionBar(earned: number) {
  return Math.max(2, Math.min(100, Math.round((earned / 1000) * 100)));
}

export type Contributor = {
  id: string;
  name: string;
  username: string | null;
  location: string | null;
  avatarUrl: string | null;
  plan: Plan;
  points: number;
};

export function rewardFor(key: string) {
  return REWARDS.find((reward) => reward.key === key) ?? null;
}

/**
 * Credits points, notifies the member, and pays the inviter their referral
 * bonus. `once` makes the award idempotent per user and reason, which is what
 * stops a repeated profile save from farming points.
 */

export type Wallet = { earned: number; used: number; balance: number };
