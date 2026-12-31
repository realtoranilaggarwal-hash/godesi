"use client";

import { useEffect, useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  moveTicketTypeAction,
  removeTicketTypeAction,
  saveTicketTypeAction,
  saveTicketTypesBulkAction,
  setEventTicketSalesPausedAction,
  type BulkTicketTierInput,
} from "@/app/actions/events";
import { emptyState, type ActionState } from "@/lib/actions";
import { Alert, inputClass } from "@/components/ui";

export type TicketTypeRow = {
  id: string;
  name: string;
  price: number;
  seatsTotal: number;
  seatsBooked: number;
  /** Optional YYYY-MM-DD start date in the event's timezone. */
  salesStartDate?: string | null;
  /** Optional HH:MM start time in the event's timezone (blank = 00:00). */
  salesStartTime?: string | null;
  /** Optional YYYY-MM-DD inclusive last day on sale in the event's timezone. */
  salesEndDate?: string | null;
  /** Optional HH:MM end time in the event's timezone (blank = end of day). */
  salesEndTime?: string | null;
  /** Human-readable window status (e.g. "Sale ended Dec 19" or "Until Dec 31, 7:00 PM"). */
  saleStatusLabel?: string | null;
  saleEnded?: boolean;
  /** Manually marked Sold Out by organiser (shown as "Sold out" to buyers). */
  soldOut?: boolean;
  /** Hidden from the public event page. */
  hidden?: boolean;
  kind?: string | null;
};

type RowDraft = {
  name: string;
  price: string;
  seatsTotal: string;
  salesStart: string;
  salesStartTime: string;
  salesEnd: string;
  salesEndTime: string;
  badSalesStart: boolean;
  badSalesEnd: boolean;
  soldOut: boolean;
  /** True only when the organiser explicitly toggled the Sold Out checkbox. */
  soldOutTouched: boolean;
  hidden: boolean;
  acceptPayoutTerms: boolean;
};

function isEffectivelySoldOut(tier: TicketTypeRow): boolean {
  return Boolean(
    tier.soldOut || tier.saleEnded || tier.seatsTotal <= tier.seatsBooked,
  );
}

function draftFromTier(tier: TicketTypeRow): RowDraft {
  return {
    name: tier.name,
    price: String(tier.price),
    seatsTotal: String(tier.seatsTotal),
    salesStart: tier.salesStartDate ?? "",
    salesStartTime: tier.salesStartTime ?? "",
    salesEnd: tier.salesEndDate ?? "",
    salesEndTime: tier.salesEndTime ?? "",
    badSalesStart: false,
    badSalesEnd: false,
    soldOut: isEffectivelySoldOut(tier),
    soldOutTouched: false,
    hidden: Boolean(tier.hidden),
    acceptPayoutTerms: false,
  };
}

function isRowDirty(tier: TicketTypeRow, draft: RowDraft | undefined): boolean {
  if (!draft) return false;
  const base = draftFromTier(tier);
  return (
    draft.name !== base.name ||
    draft.price !== base.price ||
    draft.seatsTotal !== base.seatsTotal ||
    draft.salesStart !== base.salesStart ||
    draft.salesStartTime !== base.salesStartTime ||
    draft.salesEnd !== base.salesEnd ||
    draft.salesEndTime !== base.salesEndTime ||
    draft.badSalesStart ||
    draft.badSalesEnd ||
    draft.soldOut !== base.soldOut ||
    draft.hidden !== base.hidden
  );
}

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
    >
      {pending ? "Adding…" : "Save new ticket"}
    </button>
  );
}

function MoveButton({
  direction,
  disabled,
}: {
  direction: "up" | "down";
  disabled: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-label={direction === "up" ? "Move ticket up" : "Move ticket down"}
      title={direction === "up" ? "Move up" : "Move down"}
      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-35"
    >
      {direction === "up" ? "↑" : "↓"}
    </button>
  );
}

function RemoveButton({ seatsBooked }: { seatsBooked: number }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title={
        seatsBooked > 0
          ? "Removes this ticket type from the event page while keeping existing buyers' tickets"
          : "Delete this ticket type"
      }
      className="whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
    >
      {pending ? "…" : "Remove"}
    </button>
  );
}

function TicketTierTableRow({
  eventId,
  currency,
  tier,
  draft,
  dirty,
  saving,
  rowFeedback,
  index,
  total,
  needsPayoutTerms,
  onChange,
  onSaveRow,
}: {
  eventId: string;
  currency: string;
  tier: TicketTypeRow;
  draft: RowDraft;
  dirty: boolean;
  saving: boolean;
  rowFeedback: ActionState | undefined;
  index: number;
  total: number;
  needsPayoutTerms: boolean;
  onChange: (patch: Partial<RowDraft>) => void;
  onSaveRow: () => void;
}) {
  const [moved, move] = useFormState(moveTicketTypeAction, emptyState);
  const [removed, remove] = useFormState(removeTicketTypeAction, emptyState);
  const state =
    removed.error || removed.success
      ? removed
      : moved.error || moved.success
        ? moved
        : rowFeedback ?? emptyState;

  const seatsNum = Number(draft.seatsTotal);
  const seatsAvailable = Number.isFinite(seatsNum)
    ? Math.max(0, seatsNum - tier.seatsBooked)
    : Math.max(0, tier.seatsTotal - tier.seatsBooked);

  function handleSoldOutToggle(checked: boolean) {
    if (!checked && tier.saleEnded && draft.salesEnd === (tier.salesEndDate ?? "")) {
      // Unchecking Sold Out on a sale-ended tier clears the expired end date/time so
      // saving actually puts the ticket back on sale.
      onChange({ soldOut: false, soldOutTouched: true, salesEnd: "", salesEndTime: "" });
      return;
    }
    onChange({ soldOut: checked, soldOutTouched: true });
  }

  return (
    <>
      <tr
        className={`border-b border-slate-200 align-top ${
          draft.hidden
            ? "bg-slate-100/80 opacity-75"
            : dirty
              ? "bg-indigo-50/35"
              : "bg-white"
        }`}
      >
        <td className="p-2.5">
          <input
            name="name"
            required
            value={draft.name}
            onChange={(e) => onChange({ name: e.target.value })}
            aria-label="Ticket type name"
            className="w-full min-w-[230px] rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            {tier.saleStatusLabel ? (
              <span
                className={`rounded-md px-1.5 py-0.5 font-semibold ${
                  draft.soldOut || tier.saleEnded
                    ? "bg-rose-50 text-rose-700"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                {tier.saleStatusLabel}
                {tier.saleEnded && draft.soldOut ? " · shows Sold out" : ""}
              </span>
            ) : draft.soldOut ? (
              <span className="rounded-md bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-700">
                Sold out
              </span>
            ) : null}
            {draft.hidden ? (
              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 font-semibold text-slate-700">
                Hidden from buyers
              </span>
            ) : null}
            {dirty ? (
              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                Unsaved
              </span>
            ) : null}
          </div>
          {needsPayoutTerms && tier.price === 0 ? (
            <label className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={draft.acceptPayoutTerms}
                onChange={(e) =>
                  onChange({ acceptPayoutTerms: e.target.checked })
                }
              />
              Accept payout terms for paid ticket
            </label>
          ) : null}
        </td>
        <td className="w-24 p-2.5">
          <input
            name="seatsTotal"
            type="number"
            required
            min={tier.seatsTotal === 0 ? 0 : 1}
            step={1}
            value={draft.seatsTotal}
            onChange={(e) => onChange({ seatsTotal: e.target.value })}
            aria-label="Total qty"
            title="Increase this number and click Save to add more seats"
            className="w-20 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <div className="mt-1 whitespace-nowrap text-center text-[11px] font-medium text-emerald-700">
            {seatsAvailable} left
          </div>
        </td>
        <td className="w-16 p-2.5 text-center text-sm font-semibold tabular-nums text-slate-700">
          <span className="inline-block pt-2">{tier.seatsBooked}</span>
        </td>
        <td className="w-28 p-2.5">
          <input
            name="price"
            type="number"
            required
            min={0}
            step={1}
            value={draft.price}
            onChange={(e) => onChange({ price: e.target.value })}
            aria-label={`Price (${currency})`}
            className="w-24 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-right text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </td>
        <td className="w-60 p-2.5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <input
                name="salesStart"
                type="date"
                value={draft.salesStart}
                onChange={(e) =>
                  onChange({
                    salesStart: e.target.value,
                    salesStartTime: e.target.value ? draft.salesStartTime : "",
                    badSalesStart: e.target.validity.badInput,
                  })
                }
                aria-label="Sale start date"
                title="Sale starts date (optional)"
                className="w-[132px] rounded-xl border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <input
                name="salesStartTime"
                type="time"
                value={draft.salesStartTime}
                disabled={!draft.salesStart}
                onChange={(e) => onChange({ salesStartTime: e.target.value })}
                aria-label="Sale start time"
                title="Sale start time (optional; blank = start of day)"
                className="w-[96px] rounded-xl border border-slate-300 bg-white px-1.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <div className="flex items-center gap-1">
              <input
                name="salesEnd"
                type="date"
                value={draft.salesEnd}
                onChange={(e) =>
                  onChange({
                    salesEnd: e.target.value,
                    salesEndTime: e.target.value ? draft.salesEndTime : "",
                    badSalesEnd: e.target.validity.badInput,
                  })
                }
                aria-label="Sale end date"
                title="Sale ends date (optional; after this date/time buyers see Sold out)"
                className="w-[132px] rounded-xl border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <input
                name="salesEndTime"
                type="time"
                value={draft.salesEndTime}
                disabled={!draft.salesEnd}
                onChange={(e) => onChange({ salesEndTime: e.target.value })}
                aria-label="Sale end time"
                title="Sale end time (optional; blank = end of day 11:59 PM)"
                className="w-[96px] rounded-xl border border-slate-300 bg-white px-1.5 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>
        </td>
        <td className="p-2.5 text-center">
          <label className="inline-flex cursor-pointer flex-col items-center gap-1 pt-2">
            <input
              type="checkbox"
              checked={draft.soldOut}
              onChange={(e) => handleSoldOutToggle(e.target.checked)}
              aria-label={`Mark ${tier.name} sold out`}
              title={
                draft.soldOut
                  ? "Uncheck and Save to put this ticket back on sale"
                  : "Check and Save to show this ticket as Sold out"
              }
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>
        </td>
        <td className="p-2.5 text-center">
          <label className="inline-flex cursor-pointer flex-col items-center gap-1 pt-2">
            <input
              type="checkbox"
              checked={draft.hidden}
              onChange={(e) => onChange({ hidden: e.target.checked })}
              aria-label={`Hide ${tier.name} from buyers`}
              className="h-4 w-4 rounded border-slate-300 text-slate-700 focus:ring-slate-500"
            />
          </label>
        </td>
        <td className="whitespace-nowrap p-2.5">
          <div className="flex flex-nowrap items-center justify-end gap-1 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onSaveRow}
              title="Save changes to this ticket row"
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60 ${
                dirty
                  ? "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700"
                  : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <form action={move}>
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="tierId" value={tier.id} />
              <input type="hidden" name="direction" value="up" />
              <MoveButton direction="up" disabled={index === 0} />
            </form>
            <form action={move}>
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="tierId" value={tier.id} />
              <input type="hidden" name="direction" value="down" />
              <MoveButton direction="down" disabled={index === total - 1} />
            </form>
            <form action={remove}>
              <input type="hidden" name="eventId" value={eventId} />
              <input type="hidden" name="tierId" value={tier.id} />
              <RemoveButton seatsBooked={tier.seatsBooked} />
            </form>
          </div>
        </td>
      </tr>
      {state.error || state.success ? (
        <tr className="border-b border-slate-200 bg-slate-50">
          <td colSpan={8} className="px-3 py-1.5">
            {state.error ? <Alert tone="error">{state.error}</Alert> : null}
            {state.success ? <Alert tone="success">{state.success}</Alert> : null}
          </td>
        </tr>
      ) : null}
    </>
  );
}

/**
 * Sulekha-style ticket management table: edit name, qty, price, sale dates,
 * Sold Out, Hide, and display order on one clean table, with per-row Save
 * and a Save all changes button that keeps the page in place.
 */
export function TicketTypesForm({
  eventId,
  currency,
  timeZone,
  tiers,
  needsPayoutTerms = false,
}: {
  eventId: string;
  currency: string;
  timeZone?: string;
  tiers: TicketTypeRow[];
  /** No payout terms on record yet (a free online event): ask with the first paid type. */
  needsPayoutTerms?: boolean;
}) {
  const [added, add] = useFormState(saveTicketTypeAction, emptyState);
  const [addMode, setAddMode] = useState<"closed" | "paid" | "free">("closed");
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>(() =>
    Object.fromEntries(tiers.map((t) => [t.id, draftFromTier(t)])),
  );
  const [savingRowId, setSavingRowId] = useState<string | null>(null);
  const [rowFeedback, setRowFeedback] = useState<Record<string, ActionState>>({});
  const [bulkFeedback, setBulkFeedback] = useState<ActionState>(emptyState);
  const [isBulkSaving, startBulkSave] = useTransition();

  // Keep drafts synced when server tiers change (e.g. after add/remove/save),
  // preserving any rows with unsaved edits.
  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, RowDraft> = {};
      for (const tier of tiers) {
        const existing = prev[tier.id];
        next[tier.id] = existing ?? draftFromTier(tier);
      }
      return next;
    });
  }, [tiers]);

  function updateDraft(tierId: string, patch: Partial<RowDraft>) {
    setDrafts((prev) => {
      const tier = tiers.find((t) => t.id === tierId);
      const current = prev[tierId] ?? (tier ? draftFromTier(tier) : undefined);
      if (!current) return prev;
      return { ...prev, [tierId]: { ...current, ...patch } };
    });
    setRowFeedback((prev) =>
      prev[tierId] ? { ...prev, [tierId]: emptyState } : prev,
    );
    if (bulkFeedback.error || bulkFeedback.success) {
      setBulkFeedback(emptyState);
    }
  }

  function toBulkInput(tier: TicketTypeRow): BulkTicketTierInput {
    const d = drafts[tier.id] ?? draftFromTier(tier);
    return {
      tierId: tier.id,
      name: d.name,
      price: d.price,
      seatsTotal: d.seatsTotal,
      salesStart: d.salesStart,
      salesStartTime: d.salesStartTime,
      salesEnd: d.salesEnd,
      salesEndTime: d.salesEndTime,
      // Only persist the visual Sold Out checkbox state if the organiser
      // explicitly toggled it; otherwise keep the stored manual flag so
      // restocking seats or extending salesEnd puts the tier back on sale.
      soldOut: d.soldOutTouched ? d.soldOut : Boolean(tier.soldOut),
      hidden: d.hidden,
      acceptPayoutTerms: d.acceptPayoutTerms,
    };
  }

  function handleSaveSingleRow(tier: TicketTypeRow) {
    const d = drafts[tier.id] ?? draftFromTier(tier);
    if (d.badSalesStart || d.badSalesEnd) {
      setRowFeedback((prev) => ({
        ...prev,
        [tier.id]: {
          error: "Enter a complete sale date or clear the date field before saving.",
        },
      }));
      return;
    }
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    setSavingRowId(tier.id);
    setBulkFeedback(emptyState);
    startBulkSave(async () => {
      const result = await saveTicketTypesBulkAction(eventId, [
        toBulkInput(tier),
      ]);
      setSavingRowId(null);
      setRowFeedback((prev) => ({ ...prev, [tier.id]: result }));
      if (result.success) {
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[tier.id];
          return next;
        });
      }
      if (typeof window !== "undefined") {
        requestAnimationFrame(() => window.scrollTo({ top: scrollY }));
      }
    });
  }

  const dirtyTiers = tiers.filter((t) => isRowDirty(t, drafts[t.id]));

  function handleSaveAll() {
    const targetTiers = dirtyTiers.length > 0 ? dirtyTiers : tiers;
    if (!targetTiers.length) return;
    const badRow = targetTiers.find((t) => {
      const d = drafts[t.id];
      return Boolean(d && (d.badSalesStart || d.badSalesEnd));
    });
    if (badRow) {
      setBulkFeedback({
        error: `${badRow.name}: Enter a complete sale date or clear the date field before saving.`,
      });
      return;
    }
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    setSavingRowId(null);
    setBulkFeedback(emptyState);
    startBulkSave(async () => {
      const result = await saveTicketTypesBulkAction(
        eventId,
        targetTiers.map(toBulkInput),
      );
      setBulkFeedback(result);
      if (result.success) {
        setRowFeedback({});
        setDrafts((prev) => {
          const next = { ...prev };
          for (const t of targetTiers) delete next[t.id];
          return next;
        });
      }
      if (typeof window !== "undefined") {
        requestAnimationFrame(() => window.scrollTo({ top: scrollY }));
      }
    });
  }

  const ticketTiersOnly = tiers.filter((t) => t.kind !== "SPONSOR");
  const allSalesStopped =
    ticketTiersOnly.length > 0 &&
    ticketTiersOnly.every((t) => isEffectivelySoldOut(t));

  function handleToggleAllSales(pause: boolean) {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
    setSavingRowId(null);
    setBulkFeedback(emptyState);
    startBulkSave(async () => {
      const result = await setEventTicketSalesPausedAction(eventId, pause);
      setBulkFeedback(result);
      if (result.success) {
        setRowFeedback({});
        setDrafts({});
      }
      if (typeof window !== "undefined") {
        requestAnimationFrame(() => window.scrollTo({ top: scrollY }));
      }
    });
  }

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">
          Update your ticket details{" "}
          <span className="font-normal text-slate-500">
            (price in {currency}
            {timeZone ? ` · times in ${timeZone}` : ""}; leave time blank for full day)
          </span>
        </p>
        {ticketTiersOnly.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                allSalesStopped
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {allSalesStopped ? "Ticket sales stopped" : "Ticket sales open"}
            </span>
            <button
              type="button"
              disabled={isBulkSaving}
              onClick={() => handleToggleAllSales(!allSalesStopped)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold shadow-sm transition-colors disabled:opacity-60 ${
                allSalesStopped
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-rose-600 text-white hover:bg-rose-700"
              }`}
            >
              {isBulkSaving
                ? "Updating…"
                : allSalesStopped
                  ? "Resume ticket sales"
                  : "Stop all ticket sales"}
            </button>
          </div>
        ) : null}
      </div>

      {tiers.length ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <th className="p-2.5">Ticket name</th>
                <th className="w-24 whitespace-nowrap p-2.5 text-center">Total qty</th>
                <th className="w-16 whitespace-nowrap p-2.5 text-center">Sold</th>
                <th className="w-28 whitespace-nowrap p-2.5 text-right">Price ({currency})</th>
                <th className="w-60 whitespace-nowrap p-2.5">Sale start &amp; end (date + time)</th>
                <th className="w-20 whitespace-nowrap p-2.5 text-center">Sold Out</th>
                <th className="w-16 whitespace-nowrap p-2.5 text-center">Hide</th>
                <th className="whitespace-nowrap p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier, index) => {
                const draft = drafts[tier.id] ?? draftFromTier(tier);
                return (
                  <TicketTierTableRow
                    key={tier.id}
                    eventId={eventId}
                    currency={currency}
                    tier={tier}
                    draft={draft}
                    dirty={isRowDirty(tier, draft)}
                    saving={
                      isBulkSaving &&
                      (savingRowId === tier.id || savingRowId === null)
                    }
                    rowFeedback={rowFeedback[tier.id]}
                    index={index}
                    total={tiers.length}
                    needsPayoutTerms={needsPayoutTerms}
                    onChange={(patch) => updateDraft(tier.id, patch)}
                    onSaveRow={() => handleSaveSingleRow(tier)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {bulkFeedback.error ? (
        <Alert tone="error">{bulkFeedback.error}</Alert>
      ) : null}
      {bulkFeedback.success ? (
        <Alert tone="success">{bulkFeedback.success}</Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddMode(addMode === "paid" ? "closed" : "paid")}
            className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            + Add paid ticket
          </button>
          <button
            type="button"
            onClick={() => setAddMode(addMode === "free" ? "closed" : "free")}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            + Add free ticket
          </button>
        </div>

        {tiers.length ? (
          <button
            type="button"
            disabled={isBulkSaving}
            onClick={handleSaveAll}
            className="rounded-full bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {isBulkSaving && savingRowId === null
              ? "Saving all…"
              : dirtyTiers.length > 0
                ? `Save all changes (${dirtyTiers.length})`
                : "Save all tickets"}
          </button>
        ) : null}
      </div>

      {addMode !== "closed" ? (
        <form
          action={add}
          key={`${addMode}-${added.success ?? "new"}`}
          className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-white p-3"
        >
          <p className="text-xs font-bold text-slate-700">
            {addMode === "free" ? "Add free ticket" : "Add paid ticket"}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="eventId" value={eventId} />
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Ticket name</span>
              <input
                name="name"
                required
                placeholder={
                  addMode === "free" ? "e.g. Free RSVP" : "e.g. VIP Table"
                }
                aria-label="New ticket type name"
                className={`${inputClass} w-48`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Price ({currency})</span>
              <input
                name="price"
                type="number"
                required
                min={0}
                step={1}
                defaultValue={addMode === "free" ? 0 : undefined}
                placeholder={addMode === "free" ? "0" : "85"}
                aria-label="New ticket type price"
                className={`${inputClass} w-28`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Total qty</span>
              <input
                name="seatsTotal"
                type="number"
                required
                min={1}
                step={1}
                placeholder="50"
                aria-label="Number of seats"
                className={`${inputClass} w-24`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Sale starts (date + time)</span>
              <div className="flex items-center gap-1">
                <input
                  name="salesStart"
                  type="date"
                  aria-label="New ticket sale start date"
                  className={`${inputClass} w-36`}
                />
                <input
                  name="salesStartTime"
                  type="time"
                  aria-label="New ticket sale start time"
                  className={`${inputClass} w-28`}
                />
              </div>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Sale ends (date + time)</span>
              <div className="flex items-center gap-1">
                <input
                  name="salesEnd"
                  type="date"
                  aria-label="New ticket sale end date"
                  className={`${inputClass} w-36`}
                />
                <input
                  name="salesEndTime"
                  type="time"
                  aria-label="New ticket sale end time"
                  className={`${inputClass} w-28`}
                />
              </div>
            </label>
            <AddButton />
          </div>
          {needsPayoutTerms && addMode === "paid" ? (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" name="acceptPayoutTerms" />
              For a paid type: I understand how ticket money and fees are handled.
            </label>
          ) : null}
          {added.error ? <Alert tone="error">{added.error}</Alert> : null}
          {added.success ? <Alert tone="success">{added.success}</Alert> : null}
        </form>
      ) : added.success ? (
        <Alert tone="success">{added.success}</Alert>
      ) : null}
    </div>
  );
}
