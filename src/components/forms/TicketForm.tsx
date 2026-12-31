"use client";

import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import {
  bookTicketAction,
  previewTicketCouponAction,
  submitTicketOfferAction,
  type TicketCouponPreview,
} from "@/app/actions/events";
import { emptyState } from "@/lib/actions";
import { formatMoney, formatMoneyExact, toMinor } from "@/lib/format";
import { CARD_FEE_LABEL, cardFeeMinor } from "@/lib/cardFee";
import { VENMO_INVITE } from "@/lib/venmo";
import { FOOD_CHOICES } from "@/lib/academy";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { FormError } from "@/components/forms/FormError";
import { BALCONY_TABLES, parseAssignedBalconySeat } from "@/lib/balconySeats";

export type TicketTierOption = {
  id: string;
  name: string;
  price: number;
  seatsLeft: number;
};

const SELECT_TIER_EVENT = "godesi:select-tier";
const tierStorageKey = (eventId: string) => `godesi:tier:${eventId}`;
const COUPON_DECAY_STEP_MS = 60_000;
const NO_DECAY_COUPONS = new Set(["CHIC10", "SAMAJ", "TIT"]);
const couponLockKey = (eventId: string, code: string) =>
  `godesi_coupon_decay_v1:${eventId}:${code.trim().toUpperCase()}`;

function readLocalCouponExpiry(eventId: string, code: string): number {
  if (NO_DECAY_COUPONS.has(code.trim().toUpperCase())) return 0;
  try {
    return Number(window.localStorage.getItem(couponLockKey(eventId, code)) || "0");
  } catch {
    return 0;
  }
}

function writeLocalCouponExpiry(eventId: string, code: string, expiresAtMs: number) {
  try {
    const existing = readLocalCouponExpiry(eventId, code);
    const earliest = existing > 0 ? Math.min(existing, expiresAtMs) : expiresAtMs;
    window.localStorage.setItem(couponLockKey(eventId, code), String(earliest));
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Anchor link to #tickets that also pre-selects the clicked tier in TicketForm. */
export function TicketTierLink({
  eventId,
  tierId,
  className,
  children,
}: {
  eventId: string;
  tierId: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href="#tickets"
      onClick={() => {
        try {
          window.sessionStorage.setItem(tierStorageKey(eventId), tierId);
        } catch {
          // Ignore storage errors in private browsing.
        }
        window.dispatchEvent(
          new CustomEvent(SELECT_TIER_EVENT, { detail: tierId }),
        );
      }}
      className={className}
    >
      {children}
    </a>
  );
}

/** A ticket-shaped option: price stub on the left, perforation, name and seats on the right. */
function TicketStub({
  name,
  price,
  currency,
  seatsLeft,
  hideSeatsLeft = false,
  selected,
  action,
  was,
}: {
  name: string;
  price: number;
  /** Price before a coupon, shown struck through. */
  was?: number;
  currency: string;
  seatsLeft: number;
  hideSeatsLeft?: boolean;
  selected: boolean;
  /** Shown in place of the tick, e.g. a − / + counter. */
  action?: React.ReactNode;
}) {
  const soldOut = seatsLeft <= 0;
  return (
    <span
      className={`relative flex min-w-0 overflow-hidden rounded-xl border-2 transition ${
        soldOut
          ? "border-slate-200 bg-slate-50 opacity-75"
          : selected
            ? "border-indigo-600 bg-indigo-50 shadow-md"
            : "border-slate-200 bg-white hover:border-indigo-300"
      }`}
    >
      <span
        className={`flex w-24 shrink-0 flex-col items-center justify-center px-2 py-3 text-center ${
          soldOut
            ? "bg-slate-200 text-slate-600"
            : selected
              ? "bg-indigo-600 text-white"
              : "bg-amber-100 text-amber-900"
        }`}
      >
        <span className="text-xl" aria-hidden>
          🎟️
        </span>
        {was ? (
          <span className="text-[11px] font-semibold leading-tight line-through opacity-70">
            {formatMoney(was, currency)}
          </span>
        ) : null}
        <span className="text-sm font-black leading-tight">
          {price ? formatMoneyExact(price, currency) : "FREE"}
        </span>
      </span>
      <span
        className="relative w-0 border-l-2 border-dashed border-slate-300"
        aria-hidden
      >
        <span className="absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-slate-200 bg-white" />
        <span className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full border-2 border-slate-200 bg-white" />
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-3">
        <span className="min-w-0">
          <span className="block break-words font-bold text-slate-900">
            {name}
          </span>
          {soldOut ? (
            <span className="mt-0.5 inline-block rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
              Sold out
            </span>
          ) : hideSeatsLeft ? null : (
            <span className="block text-xs text-slate-500">
              {seatsLeft} ticket{seatsLeft === 1 ? "" : "s"} left
            </span>
          )}
        </span>
        {soldOut ? null : action ?? (
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black ${
              selected
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-300 text-transparent"
            }`}
            aria-hidden
          >
            ✓
          </span>
        )}
      </span>
    </span>
  );
}

export function TicketForm({
  eventId,
  price,
  currency,
  seatsLeft,
  hideSeatsLeft = false,
  maxPerBooking,
  tiers,
  defaultName,
  defaultEmail,
  askReferredBy = false,
  askFood = false,
  askQuestions = false,
  minAge,
  nameLabel = "Your name",
  promoCodesHref,
  ambassadorCode,
  initialCounts,
  initialCoupon,
  offlinePay,
  importedRsvp = false,
}: {
  eventId: string;
  price: number;
  currency: string;
  seatsLeft: number;
  /** Leave out "N tickets left" (the event has the hide-seats-left tag). */
  hideSeatsLeft?: boolean;
  maxPerBooking: number;
  tiers: TicketTierOption[];
  defaultName?: string;
  defaultEmail?: string;
  askReferredBy?: boolean;
  /** Ask a food choice and allergies for catering. */
  askFood?: boolean;
  /** Take an optional question for the speaker. */
  askQuestions?: boolean;
  /** Youngest age allowed in; buyers tick that they understand. */
  minAge?: number | null;
  nameLabel?: string;
  /** Where the event lists sponsor promo codes, e.g. "#sponsors". */
  promoCodesHref?: string;
  /** Ambassador tracking code from a godesi.com/r/<code> link. */
  ambassadorCode?: string;
  /** True for events imported from external websites (RSVP only, not confirmed free tickets). */
  importedRsvp?: boolean;
  /** Tickets to pre-pick, e.g. from a comp email link. */
  initialCounts?: Record<string, number>;
  /** Coupon from a share or comp link: applied and priced as soon as the form opens. */
  initialCoupon?: string;
  /** Zelle/Venmo details when the organiser takes payments outside card checkout. */
  offlinePay?: {
    zelleTo: string | null;
    venmoHandle: string | null;
    payContacts: string | null;
    venmoUrl?: string | null;
    venmoQr?: string | null;
    zelleQr?: string | null;
  };
}) {
  const [state, formAction] = useFormState(bookTicketAction, emptyState);
  const bookable = tiers.filter((tier) => tier.seatsLeft > 0);
  const assignedSeatTiers = tiers
    .map((tier) => ({ tier, seat: parseAssignedBalconySeat(tier.name) }))
    .filter(
      (row): row is { tier: TicketTierOption; seat: { table: string; seat: number } } =>
        Boolean(row.seat),
    );
  const [balconyOpen, setBalconyOpen] = useState<boolean>(() =>
    Boolean(
      initialCounts &&
        assignedSeatTiers.some(({ tier }) => (initialCounts[tier.id] ?? 0) > 0),
    ),
  );
  const [selectedBalconySeatId, setSelectedBalconySeatId] = useState<string>("");
  const regularTiers = tiers.filter((tier) => !parseAssignedBalconySeat(tier.name));
  const regularBookable = bookable.filter((tier) => !parseAssignedBalconySeat(tier.name));
  const tiered = tiers.length > 0;
  const allTiersSoldOut = tiered && bookable.length === 0;
  const defaultTier = regularBookable[0] ?? bookable[0];
  const [counts, setCounts] = useState<Record<string, number>>(
    initialCounts ?? (defaultTier ? { [defaultTier.id]: 1 } : {}),
  );
  const balconyTableSummaries = BALCONY_TABLES.map((table) => {
    const seats = assignedSeatTiers
      .filter((row) => row.seat.table === table)
      .sort((a, b) => a.seat.seat - b.seat.seat);
    const availableCount = seats.filter(({ tier }) => tier.seatsLeft > 0).length;
    const openCount = seats.filter(
      ({ tier }) => tier.seatsLeft > 0 && (counts[tier.id] ?? 0) === 0,
    ).length;
    return { table, seats, availableCount, openCount };
  });
  const totalBalconyAvailable = balconyTableSummaries.reduce(
    (sum, t) => sum + t.availableCount,
    0,
  );
  const activeBalconyTable =
    balconyTableSummaries.find((t) => t.openCount > 0) ??
    balconyTableSummaries.find((t) => t.availableCount > 0) ??
    null;
  const activeBalconySeatId =
    activeBalconyTable?.seats.some(({ tier }) => tier.id === selectedBalconySeatId)
      ? selectedBalconySeatId
      : "";
  const balconyPrice =
    activeBalconyTable?.seats[0]?.tier.price ?? assignedSeatTiers[0]?.tier.price ?? 0;
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState(defaultName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [payMethod, setPayMethod] = useState<"card" | "zelle" | "venmo">("card");
  const [couponInput, setCouponInput] = useState(initialCoupon ?? "");
  const [couponCode, setCouponCode] = useState(normalizeCode(initialCoupon ?? ""));
  const [couponNonce, setCouponNonce] = useState(0);
  const [coupon, setCoupon] = useState<Extract<TicketCouponPreview, { ok: true }> | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [offerPrice, setOfferPrice] = useState("");
  const [offerNotes, setOfferNotes] = useState("");
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerSuccess, setOfferSuccess] = useState<string | null>(null);

  const bookableKey = bookable.map((tier) => tier.id).join(",");
  const hasInitialCounts = Boolean(initialCounts);
  useEffect(() => {
    const ids = new Set(bookableKey ? bookableKey.split(",") : []);
    const clearStored = () => {
      try {
        window.sessionStorage.removeItem(tierStorageKey(eventId));
      } catch {
        // Ignore storage errors in private browsing.
      }
    };
    const pick = (tierId: string | null) => {
      if (!tierId || !ids.has(tierId)) return false;
      setCounts({ [tierId]: 1 });
      return true;
    };
    if (!hasInitialCounts) {
      const fromQuery = new URLSearchParams(window.location.search).get("tier");
      let fromStorage: string | null = null;
      try {
        fromStorage = window.sessionStorage.getItem(tierStorageKey(eventId));
      } catch {
        // Ignore storage errors in private browsing.
      }
      if (pick(fromQuery ?? fromStorage) && !fromQuery && fromStorage) {
        clearStored();
      }
    }
    const onSelect = (event: Event) => {
      const tierId = (event as CustomEvent<string>).detail ?? null;
      if (pick(tierId)) clearStored();
    };
    window.addEventListener(SELECT_TIER_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_TIER_EVENT, onSelect);
  }, [bookableKey, eventId, hasInitialCounts]);

  const lines = bookable
    .map((tier) => ({ tier, count: counts[tier.id] ?? 0 }))
    .filter((line) => line.count > 0);
  const maxSeats = Math.max(1, Math.min(maxPerBooking, seatsLeft));
  const single = Math.min(Math.max(1, quantity || 1), maxSeats);
  const count = tiered
    ? lines.reduce((sum, line) => sum + line.count, 0)
    : single;
  const total = tiered
    ? lines.reduce((sum, line) => sum + line.tier.price * line.count, 0)
    : price * single;
  const paid = tiered ? bookable.some((tier) => tier.price > 0) : price > 0;
  const couponLinesKey = JSON.stringify(
    tiered
      ? lines.map((line) => ({ tierId: line.tier.id, quantity: line.count }))
      : [{ tierId: null, quantity: single }],
  );

  useEffect(() => {
    if (!couponCode || !paid || couponLinesKey === "[]") {
      setCoupon(null);
      setCouponError(null);
      setCheckingCoupon(false);
      return;
    }
    const localExpiry = readLocalCouponExpiry(eventId, couponCode);
    if (localExpiry > 0 && Date.now() >= localExpiry) {
      setCoupon(null);
      setCouponError(
        `Coupon ${couponCode} has collapsed to 0% and expired for your IP address/computer. Once gone, it cannot be used again here.`,
      );
      setCheckingCoupon(false);
      return;
    }
    let cancelled = false;
    setCheckingCoupon(true);
    previewTicketCouponAction({ eventId, code: couponCode, lines: JSON.parse(couponLinesKey) })
      .then((result) => {
        if (cancelled) return;
        if (result.ok && result.decay) {
          writeLocalCouponExpiry(eventId, result.code, result.decay.expiresAtMs);
        }
        setCoupon(result.ok ? result : null);
        setCouponError(result.ok ? null : result.error);
      })
      .catch(() => {
        if (cancelled) return;
        setCoupon(null);
        setCouponError("Could not check that coupon. Try again.");
      })
      .finally(() => {
        if (!cancelled) setCheckingCoupon(false);
      });
    return () => {
      cancelled = true;
    };
  }, [couponCode, couponLinesKey, couponNonce, eventId, paid]);

  useEffect(() => {
    if (!coupon?.decay) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= coupon.decay!.expiresAtMs) {
        writeLocalCouponExpiry(eventId, coupon.code, coupon.decay!.expiresAtMs);
        setCoupon(null);
        setCouponError(
          `Coupon ${coupon.code} has collapsed to 0% and expired for your IP address/computer. Once gone, it cannot be used again here.`,
        );
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [coupon, eventId]);

  const liveDecay = (() => {
    if (!coupon?.decay) return null;
    const { initialPct, firstSeenAtMs, expiresAtMs, eligibleMinor } = coupon.decay;
    const elapsedMs = Math.max(0, nowMs - firstSeenAtMs);
    const elapsedMinutes = Math.floor(elapsedMs / COUPON_DECAY_STEP_MS);
    const currentPct = Math.max(0, initialPct - elapsedMinutes);
    const remainingMs = Math.max(0, expiresAtMs - nowMs);
    const nextDropInMs =
      currentPct <= 0 || remainingMs <= 0
        ? 0
        : COUPON_DECAY_STEP_MS - (elapsedMs % COUPON_DECAY_STEP_MS);
    const discountMinor = Math.min(Math.round((eligibleMinor * currentPct) / 100), toMinor(total));
    return { currentPct, remainingMs, nextDropInMs, discountMinor };
  })();

  const activePercent = liveDecay ? liveDecay.currentPct : (coupon?.percent ?? null);
  const discount = liveDecay ? liveDecay.discountMinor / 100 : coupon ? coupon.discountMinor / 100 : 0;
  const net = Math.max(0, Math.round((total - discount) * 100) / 100);
  /** A percent code's price per ticket, for the struck-through stub; regular price once a capped code runs out. */
  function couponPrice(tierId: string | null, unit: number, quantity: number) {
    if (!activePercent || !unit) return null;
    if (coupon?.tierLimits) {
      const limit = tierId
        ? coupon.tierLimits.find((item) => item.tierId === tierId)
        : null;
      if (!limit || quantity > limit.maxQuantity) return null;
    }
    return Math.round(unit * (100 - activePercent)) / 100;
  }

  async function submitOffer() {
    setOfferError(null);
    setOfferSuccess(null);
    if (count < 1) {
      setOfferError("Pick at least one ticket first.");
      return;
    }
    const offeredMajor = Number(offerPrice.replace(/[$,\s]/g, ""));
    if (!Number.isFinite(offeredMajor) || offeredMajor < 1) {
      setOfferError("Enter a valid offer price (e.g. 150).");
      return;
    }
    setOfferSubmitting(true);
    try {
      const result = await submitTicketOfferAction({
        eventId,
        name: buyerName,
        phone: buyerPhone || undefined,
        notes: offerNotes || undefined,
        offeredMajor,
        lines: tiered
          ? lines.map((line) => ({ tierId: line.tier.id, quantity: line.count }))
          : [{ tierId: null, quantity: single }],
      });
      if (!result.ok) {
        setOfferError(result.error);
      } else {
        setOfferSuccess(
          `Offer of ${formatMoneyExact(result.offeredMinor / 100, result.currency)} sent! The event organizer can come back to confirm or counter your offer.`,
        );
        setOfferPrice("");
        setOfferNotes("");
      }
    } catch {
      setOfferError("Could not send your offer. Please try again.");
    } finally {
      setOfferSubmitting(false);
    }
  }
  const ticketWord = `ticket${count === 1 ? "" : "s"}`;
  const hasOffline = Boolean(offlinePay?.zelleTo || offlinePay?.venmoHandle);
  const cardFee =
    payMethod === "card" ? cardFeeMinor(toMinor(net), currency) / 100 : 0;

  const chosenBalconySeats = assignedSeatTiers
    .filter(({ tier }) => (counts[tier.id] ?? 0) > 0)
    .sort((a, b) => a.seat.table.localeCompare(b.seat.table) || a.seat.seat - b.seat.seat);
  const atMaxTickets = count >= maxPerBooking;

  function setTierCount(tier: TicketTierOption, next: number) {
    const others = count - (counts[tier.id] ?? 0);
    const cap = Math.max(0, Math.min(tier.seatsLeft, maxPerBooking - others));
    setCounts({ ...counts, [tier.id]: Math.max(0, Math.min(cap, next)) });
  }

  function addSelectedBalconySeat() {
    if (!activeBalconySeatId || atMaxTickets) return;
    const match = assignedSeatTiers.find(({ tier }) => tier.id === activeBalconySeatId);
    if (!match || match.tier.seatsLeft <= 0) return;
    setTierCount(match.tier, 1);
    setSelectedBalconySeatId("");
  }

  if (allTiersSoldOut) {
    return (
      <div className="space-y-3">
        {regularTiers.map((tier) => (
          <div key={tier.id}>
            <TicketStub
              name={tier.name}
              price={tier.price}
              currency={currency}
              seatsLeft={0}
              hideSeatsLeft={hideSeatsLeft}
              selected={false}
            />
          </div>
        ))}
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
          All tickets are currently sold out.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <FormError>{state.error}</FormError>
      <input type="hidden" name="eventId" value={eventId} />
      {ambassadorCode ? (
        <input type="hidden" name="promoCode" value={ambassadorCode} />
      ) : null}

      {tiered ? (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold text-slate-700">
            1. How many of each ticket?
          </legend>
          <input type="hidden" name="quantity" value={count} />
          {bookable.map((tier) => (
            <input
              key={`quantity-${tier.id}`}
              type="hidden"
              name={`qty_${tier.id}`}
              value={counts[tier.id] ?? 0}
            />
          ))}
          {regularTiers.map((tier) => {
            const value = counts[tier.id] ?? 0;
            const others = count - value;
            const cap = Math.min(tier.seatsLeft, maxPerBooking - others);
            return (
              <div key={tier.id}>
                <TicketStub
                  name={tier.name}
                  price={couponPrice(tier.id, tier.price, value) ?? tier.price}
                  was={couponPrice(tier.id, tier.price, value) === null ? undefined : tier.price}
                  currency={currency}
                  seatsLeft={tier.seatsLeft}
                  hideSeatsLeft={hideSeatsLeft}
                  selected={value > 0}
                  action={
                    tier.seatsLeft <= 0 ? undefined : (
                      <span className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setTierCount(tier, value - 1)}
                          disabled={value <= 0}
                          className="h-9 w-9 rounded-lg border border-slate-300 bg-white text-lg font-bold disabled:opacity-40"
                          aria-label={`One less ${tier.name} ticket`}
                        >
                          −
                        </button>
                        <span
                          className="w-6 text-center text-lg font-black"
                          aria-live="polite"
                        >
                          {value}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTierCount(tier, value + 1)}
                          disabled={value >= cap}
                          className="h-9 w-9 rounded-lg border border-slate-300 bg-white text-lg font-bold disabled:opacity-40"
                          aria-label={`One more ${tier.name} ticket`}
                        >
                          +
                        </button>
                      </span>
                    )
                  }
                />
              </div>
            );
          })}
          {assignedSeatTiers.length ? (
            <div
              className={`mt-4 rounded-2xl border p-4 ${
                totalBalconyAvailable <= 0
                  ? "border-slate-200 bg-slate-50 opacity-60"
                  : balconyOpen || chosenBalconySeats.length
                    ? "border-amber-400 bg-amber-50/50"
                    : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Assigned Balcony Seat
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    $75 till Dec 20 · $85 from Dec 21 · All-inclusive food, open bar till midnight, DJ &amp; dance floor.
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-amber-800">
                    {formatMoney(balconyPrice, currency)}
                    {chosenBalconySeats.length ? (
                      <span className="ml-2 text-xs font-semibold text-slate-600">
                        · {chosenBalconySeats.length}{" "}
                        {chosenBalconySeats.length === 1 ? "seat" : "seats"} selected
                      </span>
                    ) : null}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={totalBalconyAvailable <= 0}
                  aria-expanded={balconyOpen}
                  onClick={() => setBalconyOpen((open) => !open)}
                  className="shrink-0 rounded-lg border border-amber-500 bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {totalBalconyAvailable <= 0
                    ? "Sold out"
                    : balconyOpen
                      ? "Hide seats"
                      : "Select seats"}
                </button>
              </div>
              {balconyOpen && activeBalconyTable ? (
                <div className="mt-3 rounded-xl border border-amber-200 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      Table {activeBalconyTable.table}
                    </p>
                    {!hideSeatsLeft ? (
                      <span className="text-xs text-slate-500">
                        {activeBalconyTable.openCount}{" "}
                        {activeBalconyTable.openCount === 1 ? "seat" : "seats"} left
                      </span>
                    ) : null}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                    <div>
                      <label
                        htmlFor="balcony-seat"
                        className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Seat
                      </label>
                      <select
                        id="balcony-seat"
                        className={`${inputClass} disabled:opacity-50`}
                        disabled={activeBalconyTable.openCount === 0}
                        value={activeBalconySeatId}
                        onChange={(event) => setSelectedBalconySeatId(event.target.value)}
                      >
                        <option value="">
                          Select a seat at Table {activeBalconyTable.table}…
                        </option>
                        {activeBalconyTable.seats.map(({ tier, seat }) => {
                          const unavailable = tier.seatsLeft <= 0;
                          const alreadyChosen = (counts[tier.id] ?? 0) > 0;
                          return (
                            <option
                              key={tier.id}
                              value={tier.id}
                              disabled={unavailable || alreadyChosen}
                            >
                              {unavailable
                                ? `Seat ${seat.seat} — sold`
                                : alreadyChosen
                                  ? `Seat ${seat.seat} — added`
                                  : `Seat ${seat.seat} — ${formatMoney(tier.price, currency)}`}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={!activeBalconySeatId || atMaxTickets}
                      onClick={addSelectedBalconySeat}
                      className="h-10 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Add seat
                    </button>
                  </div>
                </div>
              ) : null}
              {atMaxTickets ? (
                <p className="mt-2 text-xs font-medium text-amber-800">
                  Maximum {maxPerBooking} tickets per order reached. Remove a ticket to add another seat.
                </p>
              ) : null}
              {chosenBalconySeats.length ? (
                <ul className="mt-3 space-y-2 border-t border-amber-200/80 pt-3">
                  {chosenBalconySeats.map(({ tier, seat }) => (
                    <li
                      key={tier.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-white px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-900">
                        Table {seat.table} · Seat {seat.seat} —{" "}
                        <span className="font-bold text-amber-800">
                          {formatMoney(tier.price, currency)}
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove Table ${seat.table} · Seat ${seat.seat}`}
                        onClick={() => setTierCount(tier, 0)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-700"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <p className="text-xs text-slate-500">
            Mix ticket types in one order, up to {maxPerBooking} tickets.
          </p>
        </fieldset>
      ) : (
        <>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold text-slate-700">
              1. Your ticket
            </legend>
            <TicketStub
              name="General admission"
              price={couponPrice(null, price, single) ?? price}
              was={couponPrice(null, price, single) === null ? undefined : price}
              currency={currency}
              seatsLeft={seatsLeft}
              hideSeatsLeft={hideSeatsLeft}
              selected
            />
          </fieldset>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              2. How many tickets?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, single - 1))}
                disabled={single <= 1}
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold disabled:opacity-40"
                aria-label="One less ticket"
              >
                −
              </button>
              <input
                name="quantity"
                type="number"
                min={1}
                max={maxSeats}
                value={single}
                onChange={(event) => setQuantity(Number(event.target.value))}
                required
                className={`${inputClass} w-20 text-center`}
                aria-label="Number of tickets"
              />
              <button
                type="button"
                onClick={() => setQuantity(Math.min(maxSeats, single + 1))}
                disabled={single >= maxSeats}
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold disabled:opacity-40"
                aria-label="One more ticket"
              >
                +
              </button>
              <span className="text-xs text-slate-500">max {maxSeats}</span>
            </div>
          </div>
        </>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-700">
          {tiered ? 2 : 3}. Where should we send your tickets?
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={nameLabel}>
            <input
              name="buyerName"
              required
              value={buyerName}
              onChange={(event) => setBuyerName(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Email (your tickets go here)">
            <input
              name="buyerEmail"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field
            label="Phone number"
            hint={
              importedRsvp
                ? "Recommended — so the organiser can reach you"
                : "Optional"
            }
          >
            <input
              name="buyerPhone"
              type="tel"
              placeholder="(555) 123-4567"
              value={buyerPhone}
              onChange={(event) => setBuyerPhone(event.target.value)}
              className={inputClass}
            />
          </Field>
          {askReferredBy ? (
            <Field
              label="Referred by"
              hint="Optional — who invited you? The organiser sees this."
            >
              <input
                name="referredBy"
                maxLength={120}
                placeholder="Name of the person or group"
                className={inputClass}
              />
            </Field>
          ) : null}
          {askFood ? (
            <>
              <Field label="Food preference" hint="For catering — one choice per registration">
                <select name="foodChoice" required defaultValue="" className={inputClass}>
                  <option value="" disabled>
                    Pick one
                  </option>
                  {FOOD_CHOICES.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Food allergies or dietary restrictions" hint="Optional">
                <input
                  name="dietNote"
                  maxLength={200}
                  placeholder="e.g. nut allergy, Jain, vegan"
                  className={inputClass}
                />
              </Field>
            </>
          ) : null}
          {askQuestions ? (
            <div className="sm:col-span-2">
              <Field label="Questions for the speaker" hint="Optional">
                <textarea
                  name="question"
                  maxLength={500}
                  rows={2}
                  className={inputClass}
                />
              </Field>
            </div>
          ) : null}
          {paid ? (
            <Field label="Coupon code" hint="Optional — from the organiser">
              <div className="flex gap-2">
                <input
                  name="couponCode"
                  value={couponInput}
                  onChange={(event) => {
                    setCouponInput(event.target.value);
                    if (normalizeCode(event.target.value) !== couponCode) setCouponCode("");
                  }}
                  placeholder="e.g. EARLYBIRD"
                  className={`${inputClass} uppercase`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode(normalizeCode(couponInput));
                    setCouponNonce((nonce) => nonce + 1);
                  }}
                  disabled={!couponInput.trim() || checkingCoupon}
                  className="shrink-0 rounded-lg border-2 border-indigo-600 px-3 text-sm font-bold text-indigo-700 disabled:opacity-40"
                >
                  {checkingCoupon ? "Checking…" : "Apply"}
                </button>
              </div>
              {couponError ? (
                <p className="mt-1 text-xs font-semibold text-rose-700">{couponError}</p>
              ) : coupon ? (
                <div className="mt-1 space-y-1">
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    ✓ {coupon.code} applied ({liveDecay ? `${liveDecay.currentPct}% off` : coupon.label})
                    {discount ? ` — you save ${formatMoneyExact(discount, currency)}` : ""}
                  </p>
                  {liveDecay ? (
                    <p className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                      ⏳ Discount drops 1% every minute — next drop in {formatCountdown(liveDecay.nextDropInMs)} ·{" "}
                      {formatCountdown(liveDecay.remainingMs)} left before it expires for your IP/computer.
                    </p>
                  ) : null}
                </div>
              ) : couponInput.trim() && !checkingCoupon ? (
                <p className="mt-1 text-xs text-slate-500">Tap Apply to see your discount.</p>
              ) : null}
              {promoCodesHref ? (
                <a
                  href={promoCodesHref}
                  className="mt-1 inline-block text-sm font-bold text-amber-700 underline"
                >
                  🎟️ How to get a sponsor discount code
                </a>
              ) : null}
            </Field>
          ) : null}
        </div>
      </div>

      {paid && net > 0 && hasOffline && offlinePay ? (
        <fieldset className="space-y-2 rounded-xl border border-slate-200 p-3 text-sm">
          <legend className="px-1 font-bold text-slate-900">How are you paying?</legend>
          <input type="hidden" name="payMethod" value={payMethod} />
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["card", cardFeeMinor(toMinor(net), currency) ? `💳 Card (+${CARD_FEE_LABEL})` : "💳 Card"],
                ...(offlinePay.zelleTo ? [["zelle", "Zelle"]] : []),
                ...(offlinePay.venmoHandle ? [["venmo", "Venmo"]] : []),
              ] as [typeof payMethod, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPayMethod(value)}
                aria-pressed={payMethod === value}
                className={`rounded-full border px-4 py-1.5 font-semibold ${
                  payMethod === value
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {payMethod !== "card" ? (
            <div className="space-y-2 rounded-lg bg-indigo-50 p-3 text-indigo-950">
              <ol className="list-decimal space-y-1 pl-5">
                <li>
                  Send the <b>full total</b> (after any coupon discount) by{" "}
                  <b>{payMethod === "zelle" ? "Zelle" : "Venmo"}</b> to{" "}
                  {payMethod === "venmo" && offlinePay.venmoUrl ? (
                    <a href={offlinePay.venmoUrl} target="_blank" rel="noopener" className="break-all font-bold underline">
                      {offlinePay.venmoHandle}
                    </a>
                  ) : (
                    <b className="break-all">
                      {payMethod === "zelle" ? offlinePay.zelleTo : offlinePay.venmoHandle}
                    </b>
                  )}
                  , with your name in the memo.
                </li>
                <li>
                  Call or text the organiser
                  {offlinePay.payContacts ? ` (${offlinePay.payContacts})` : ""} to confirm
                  you paid.
                </li>
                <li>They confirm the money arrived, and your tickets are issued.</li>
              </ol>
              {(payMethod === "venmo" ? offlinePay.venmoQr : offlinePay.zelleQr) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={(payMethod === "venmo" ? offlinePay.venmoQr : offlinePay.zelleQr)!}
                  alt={`${payMethod === "venmo" ? "Venmo" : "Zelle"} QR code for ${
                    payMethod === "venmo" ? offlinePay.venmoHandle : offlinePay.zelleTo
                  }`}
                  width={160}
                  height={160}
                  className="rounded-lg border border-indigo-200 bg-white p-1"
                />
              ) : null}
              <label className="flex items-start gap-2 font-semibold">
                <input type="checkbox" name="confirmedWithOrganizer" required className="mt-1" />
                <span>
                  I sent the payment and confirmed it with the organiser
                  {offlinePay.payContacts ? ` (${offlinePay.payContacts})` : ""}.
                </span>
              </label>
              <Field label={`Amount you sent by ${payMethod === "zelle" ? "Zelle" : "Venmo"}`}>
                <input
                  name="paidAmount"
                  inputMode="decimal"
                  required
                  placeholder={net ? String(net) : "0"}
                  className={inputClass}
                />
              </Field>
              <p className="text-xs">
                Your tickets unlock as soon as the organiser confirms the money arrived.
              </p>
              {payMethod === "venmo" ? (
                <p className="text-xs">
                  No Venmo yet?{" "}
                  <a href={VENMO_INVITE.url} target="_blank" rel="noopener" className="font-bold underline">
                    Tap to join Venmo
                  </a>{" "}
                  and you can earn a <b>$5 reward</b> when your first qualifying payment
                  is at least $5, funded by a bank account or card, and made to another
                  user within 14 days of the invite link being created (
                  <a href={VENMO_INVITE.termsUrl} target="_blank" rel="noopener" className="underline">
                    terms apply
                  </a>
                  ).
                </p>
              ) : null}
            </div>
          ) : null}
        </fieldset>
      ) : null}

      <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
        {tiered ? (
          lines.length ? (
            lines.map((line) => (
              <div
                key={line.tier.id}
                className="flex items-baseline justify-between gap-2 text-slate-600"
              >
                <span>
                  {line.count} × {line.tier.name}
                </span>
                <span>
                  {line.tier.price
                    ? formatMoney(line.tier.price * line.count, currency)
                    : importedRsvp
                      ? "RSVP"
                      : "Free"}
                </span>
              </div>
            ))
          ) : (
            <p className="text-slate-600">Pick at least one ticket above.</p>
          )
        ) : (
          <p className="text-slate-600">
            {single} × General admission
            {price ? ` @ ${formatMoney(price, currency)}` : ""}
          </p>
        )}
        {discount ? (
          <div className="flex items-baseline justify-between gap-2 font-semibold text-emerald-700">
            <span>Discount ({coupon?.code})</span>
            <span>−{formatMoneyExact(discount, currency)}</span>
          </div>
        ) : null}
        {cardFee ? (
          <div className="flex items-baseline justify-between gap-2 text-slate-600">
            <span>Card processing fee ({CARD_FEE_LABEL})</span>
            <span>{formatMoney(cardFee, currency)}</span>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 pt-1">
          <span className="font-semibold text-slate-700">Total</span>
          <span className="text-lg font-black text-slate-900">
            {net
              ? formatMoneyExact(net + cardFee, currency)
              : importedRsvp
                ? "RSVP"
                : "Free"}
          </span>
        </div>
        {importedRsvp && !net ? (
          <p className="text-xs font-medium text-amber-800">
            This is an RSVP for an imported external event — not a free ticket. Please confirm entry, tickets, and pricing directly with the respective organisers.
          </p>
        ) : null}
        {cardFee ? (
          <p className="text-xs text-slate-500">
            The card fee is charged by the payment gateway (Stripe), not by GoDesi.com or
            the organiser.
            {hasOffline ? " Pay by Zelle or Venmo to skip it." : ""}
          </p>
        ) : null}
      </div>

      {minAge ? (
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" name="ageConfirmed" required className="mt-1" />
          <span>
            I understand children under {minAge} are not permitted at this event.
          </span>
        </label>
      ) : null}

      <SubmitButton
        disabled={count < 1}
        pendingLabel={
          net && payMethod !== "card"
            ? "Sending to the organiser..."
            : net
              ? "Opening payment..."
              : importedRsvp
                ? "Submitting RSVP..."
                : "Getting your tickets..."
        }
      >
        {net && payMethod !== "card"
          ? `🎟️ I've paid — request ${count} ${ticketWord}`
          : net
          ? `🎟️ Buy ${count} ${ticketWord} — ${formatMoneyExact(net + cardFee, currency)}`
          : importedRsvp
            ? `🎟️ Submit RSVP (${count})`
            : `🎟️ Get ${count} free ${ticketWord}`}
      </SubmitButton>

      {paid ? (
        <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-sm">
          <p className="font-bold text-slate-900">💬 Or offer your own price for these tickets</p>
          <p className="text-xs text-slate-700">
            Have a group or budget in mind? Enter your offer price below — the event organizer can come back to confirm
            or counter your offer. Replies go to your signed-in account email ({defaultEmail}).
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label htmlFor={`offer-price-${eventId}`} className="block text-xs font-semibold text-slate-700">
                Your offer price ({currency})
              </label>
              <input
                id={`offer-price-${eventId}`}
                type="number"
                min="1"
                step="1"
                inputMode="decimal"
                value={offerPrice}
                onChange={(event) => setOfferPrice(event.target.value)}
                placeholder={total > 0 ? `e.g. ${Math.max(1, Math.round(total * 0.85))}` : "e.g. 150"}
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor={`offer-note-${eventId}`} className="block text-xs font-semibold text-slate-700">
                Note for organizer (optional)
              </label>
              <input
                id={`offer-note-${eventId}`}
                type="text"
                maxLength={500}
                value={offerNotes}
                onChange={(event) => setOfferNotes(event.target.value)}
                placeholder="Group size, seating, timing…"
                className={`${inputClass} mt-1`}
              />
            </div>
          </div>
          {offerError ? <p className="text-xs font-semibold text-rose-700">{offerError}</p> : null}
          {offerSuccess ? <p className="text-xs font-semibold text-emerald-800">{offerSuccess}</p> : null}
          <button
            type="button"
            onClick={submitOffer}
            disabled={offerSubmitting}
            className="w-full rounded-xl border-2 border-amber-600 bg-white px-4 py-2 text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
          >
            {offerSubmitting ? "Sending offer…" : "Submit price offer"}
          </button>
        </div>
      ) : null}

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
        <p className="font-bold">What you get</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
          {net && payMethod !== "card" ? (
            <li>The organiser checks your {payMethod === "zelle" ? "Zelle" : "Venmo"} payment and ticks yes.</li>
          ) : net ? (
            <li>Pay safely by card on the secure Stripe page.</li>
          ) : null}
          <li>
            Your ticket with a QR code opens{" "}
            {net && payMethod !== "card" ? "the moment they confirm" : "right away"}.
          </li>
          <li>
            We email it to{" "}
            <span className="break-all font-semibold">
              {email || "your email"}
            </span>
            .
          </li>
          <li>Show the QR code at the entrance, on your phone or printed.</li>
          <li>Find it any time under My tickets on your GoDesi account.</li>
        </ol>
      </div>
    </form>
  );
}

function normalizeCode(input: string) {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
