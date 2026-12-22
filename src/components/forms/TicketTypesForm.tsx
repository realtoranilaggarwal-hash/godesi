"use client";

import { useState, useTransition } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  moveTicketTypeAction,
  removeTicketTypeAction,
  saveTicketTypeAction,
} from "@/app/actions/events";
import { emptyState } from "@/lib/actions";
import { Alert, inputClass } from "@/components/ui";

export type TicketTypeRow = {
  id: string;
  name: string;
  price: number;
  seatsTotal: number;
  seatsBooked: number;
  /** Optional YYYY-MM-DD start date in the event's timezone. */
  salesStartDate?: string | null;
  /** Optional YYYY-MM-DD inclusive last day on sale in the event's timezone. */
  salesEndDate?: string | null;
  /** Human-readable window status (e.g. "Sale ended Dec 19" or "Until Dec 25"). */
  saleStatusLabel?: string | null;
  saleEnded?: boolean;
  /** Manually marked Sold Out by organiser (shown as "Sold out" to buyers). */
  soldOut?: boolean;
  /** Hidden from the public event page. */
  hidden?: boolean;
};

function SaveButton({
  formId,
  pending,
}: {
  formId: string;
  pending: boolean;
}) {
  return (
    <button
      type="submit"
      form={formId}
      disabled={pending}
      title="Save changes to this ticket row"
      className="whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
    >
      {pending ? "Saving…" : "Save"}
    </button>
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
  index,
  total,
  needsPayoutTerms,
}: {
  eventId: string;
  currency: string;
  tier: TicketTypeRow;
  index: number;
  total: number;
  needsPayoutTerms: boolean;
}) {
  const [saved, save] = useFormState(saveTicketTypeAction, emptyState);
  const [isSaving, startSave] = useTransition();
  const [moved, move] = useFormState(moveTicketTypeAction, emptyState);
  const [removed, remove] = useFormState(removeTicketTypeAction, emptyState);
  const state =
    removed.error || removed.success
      ? removed
      : moved.error || moved.success
        ? moved
        : saved;
  const formId = `tier-form-${tier.id}`;
  const seatsAvailable = Math.max(0, tier.seatsTotal - tier.seatsBooked);

  return (
    <>
      <tr
        className={`border-b border-slate-200 align-top ${
          tier.hidden ? "bg-slate-100/80 opacity-75" : "bg-white"
        }`}
      >
        <td className="p-2.5">
          <form
            id={formId}
            action={(formData) => startSave(() => save(formData))}
            className="hidden"
          >
            <input type="hidden" name="eventId" value={eventId} />
            <input type="hidden" name="tierId" value={tier.id} />
          </form>
          <input
            form={formId}
            name="name"
            required
            defaultValue={tier.name}
            aria-label="Ticket type name"
            className="w-full min-w-[230px] rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            {tier.saleStatusLabel ? (
              <span
                className={`rounded-md px-1.5 py-0.5 font-semibold ${
                  tier.saleEnded || tier.soldOut
                    ? "bg-rose-50 text-rose-700"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                {tier.saleStatusLabel}
                {tier.saleEnded ? " · shows Sold out" : ""}
              </span>
            ) : null}
            {tier.hidden ? (
              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 font-semibold text-slate-700">
                Hidden from buyers
              </span>
            ) : null}
          </div>
          {needsPayoutTerms && tier.price === 0 ? (
            <label className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <input form={formId} type="checkbox" name="acceptPayoutTerms" />
              Accept payout terms for paid ticket
            </label>
          ) : null}
        </td>
        <td className="w-24 p-2.5">
          <input
            form={formId}
            name="seatsTotal"
            type="number"
            required
            min={tier.seatsTotal === 0 ? 0 : 1}
            step={1}
            defaultValue={tier.seatsTotal}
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
            form={formId}
            name="price"
            type="number"
            required
            min={0}
            step={1}
            defaultValue={tier.price}
            aria-label={`Price (${currency})`}
            className="w-24 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-right text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </td>
        <td className="w-40 p-2.5">
          <div className="flex flex-col gap-1">
            <input
              form={formId}
              name="salesStart"
              type="date"
              defaultValue={tier.salesStartDate ?? ""}
              aria-label="Sale start date"
              title="Sale starts (optional)"
              className="w-[144px] rounded-xl border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              form={formId}
              name="salesEnd"
              type="date"
              defaultValue={tier.salesEndDate ?? ""}
              aria-label="Sale end date"
              title="Sale ends through (optional; after this date buyers see Sold out)"
              className="w-[144px] rounded-xl border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </td>
        <td className="p-2.5 text-center">
          <label className="inline-flex cursor-pointer flex-col items-center gap-1 pt-2">
            <input
              form={formId}
              type="checkbox"
              name="soldOut"
              defaultChecked={Boolean(tier.soldOut)}
              aria-label={`Mark ${tier.name} sold out`}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>
        </td>
        <td className="p-2.5 text-center">
          <label className="inline-flex cursor-pointer flex-col items-center gap-1 pt-2">
            <input
              form={formId}
              type="checkbox"
              name="hidden"
              defaultChecked={Boolean(tier.hidden)}
              aria-label={`Hide ${tier.name} from buyers`}
              className="h-4 w-4 rounded border-slate-300 text-slate-700 focus:ring-slate-500"
            />
          </label>
        </td>
        <td className="p-2.5 whitespace-nowrap">
          <div className="flex flex-nowrap items-center justify-end gap-1 pt-1">
            <SaveButton formId={formId} pending={isSaving} />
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
 * Sold Out, Hide, and display order on one clean table.
 */
export function TicketTypesForm({
  eventId,
  currency,
  tiers,
  needsPayoutTerms = false,
}: {
  eventId: string;
  currency: string;
  tiers: TicketTypeRow[];
  /** No payout terms on record yet (a free online event): ask with the first paid type. */
  needsPayoutTerms?: boolean;
}) {
  const [added, add] = useFormState(saveTicketTypeAction, emptyState);
  const [addMode, setAddMode] = useState<"closed" | "paid" | "free">("closed");

  return (
    <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">
          Update your ticket details{" "}
          <span className="font-normal text-slate-500">
            (price in {currency}; sale-ended or Sold Out rows show as &ldquo;Sold out&rdquo; to buyers)
          </span>
        </p>
      </div>

      {tiers.length ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[960px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <th className="p-2.5">Ticket name</th>
                <th className="w-24 whitespace-nowrap p-2.5 text-center">Total qty</th>
                <th className="w-16 whitespace-nowrap p-2.5 text-center">Sold</th>
                <th className="w-28 whitespace-nowrap p-2.5 text-right">Price ({currency})</th>
                <th className="w-40 whitespace-nowrap p-2.5">Sale dates</th>
                <th className="w-20 whitespace-nowrap p-2.5 text-center">Sold Out</th>
                <th className="w-16 whitespace-nowrap p-2.5 text-center">Hide</th>
                <th className="whitespace-nowrap p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier, index) => (
                <TicketTierTableRow
                  key={tier.id}
                  eventId={eventId}
                  currency={currency}
                  tier={tier}
                  index={index}
                  total={tiers.length}
                  needsPayoutTerms={needsPayoutTerms}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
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
              <span>Sale starts</span>
              <input
                name="salesStart"
                type="date"
                aria-label="New ticket sale start date"
                className={`${inputClass} w-36`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <span>Sale ends (through)</span>
              <input
                name="salesEnd"
                type="date"
                aria-label="New ticket sale end date"
                className={`${inputClass} w-36`}
              />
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
