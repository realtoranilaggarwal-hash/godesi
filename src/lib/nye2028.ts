export const NYE_2027_DRIVE_FOLDER_ID = "1dIugtFqSK5PiTUjF9mJWUZuyQHjmguUV";
export const NYE_2027_REVIEW_COOKIE = "godesi_nye2027_review_ok";
export const NYE_2027_PIXIESET_URL =
  "https://dsphotography709.pixieset.com/grandnewyearsparty2027/";
export const NYE_2027_GUEST_ALBUM_URL =
  "https://photos.app.goo.gl/VZHHn6JxF3TncsZe9";
export const NYE_2027_YOUTUBE_PLAYLIST_ID = "PLEkVYwxbudfA";
export const NYE_2027_YOUTUBE_PLAYLIST_URL =
  "https://www.youtube.com/playlist?list=PLEkVYwxbudfA&jct=Jjj8NavxypEBIDWnhmRr-w";
export const GODESI_MARKETING_YOUTUBE_PLAYLIST_ID = "PLLLlLYMtgk8Y";
export const GODESI_MARKETING_YOUTUBE_PLAYLIST_URL =
  "https://youtube.com/playlist?list=PLLLlLYMtgk8Y&si=u6J30Qbi8cRko54t";
export const GODESI_GOOGLE_REVIEW_URL =
  "https://g.page/r/CfMWuHqC-2KdEAE/review";
export const GODESI_FACEBOOK_GROUP_URL =
  "https://www.facebook.com/share/g/1BJ6UunmQt/?mibextid=wwXIfr";

export const NYE_2028_COUPON_CODE = "REALTORANIL";
export const NYE_2028_REVIEW_DISCOUNT_DOLLARS = 5;

const NYE_2028_LAUNCH_UTC = Date.UTC(2027, 0, 1, 5, 0, 0); // Jan 1, 2027 00:00 EST
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface Nye2028PriceTier {
  key: "adult" | "couple" | "kids";
  label: string;
  baseDollars: number;
  weeklyStepDollars: number;
  currentDollars: number;
  withReviewCouponDollars: number;
}

/**
 * Weekly auto-incrementing Early-Bird pricing for NYE 2028 starting Jan 1, 2027:
 * Adult starts at $80 (+$1/wk), Couple at $150 (+$2/wk), Kids at $50 (+$0.50/wk).
 * Leaving a Google review + applying code REALTORANIL takes $5 off.
 */
export function nye2028CurrentPrices(now: Date = new Date()): {
  weekNumber: number;
  tiers: Nye2028PriceTier[];
} {
  const elapsedWeeks = Math.max(
    0,
    Math.min(52, Math.floor((now.getTime() - NYE_2028_LAUNCH_UTC) / WEEK_MS)),
  );
  const specs: Array<{
    key: "adult" | "couple" | "kids";
    label: string;
    baseDollars: number;
    weeklyStepDollars: number;
  }> = [
    { key: "adult", label: "Adult (18+)", baseDollars: 80, weeklyStepDollars: 1 },
    { key: "couple", label: "Couple (Admits 2)", baseDollars: 150, weeklyStepDollars: 2 },
    { key: "kids", label: "Kids (0–12)", baseDollars: 50, weeklyStepDollars: 0.5 },
  ];
  return {
    weekNumber: elapsedWeeks + 1,
    tiers: specs.map((s) => {
      const currentDollars = Math.round((s.baseDollars + elapsedWeeks * s.weeklyStepDollars) * 100) / 100;
      return {
        ...s,
        currentDollars,
        withReviewCouponDollars: Math.max(
          0,
          Math.round((currentDollars - NYE_2028_REVIEW_DISCOUNT_DOLLARS) * 100) / 100,
        ),
      };
    }),
  };
}
