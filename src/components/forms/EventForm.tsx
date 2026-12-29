"use client";

import { useEffect, useState } from "react";
import { useFormState } from "react-dom";
import { createEventAction } from "@/app/actions/events";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { CurrencySelect } from "@/components/forms/CurrencySelect";
import { SubmitButton } from "@/components/SubmitButton";
import { WriteHelper } from "@/components/WriteHelper";
import {
  CategorySelect,
  type CategoryOption,
} from "@/components/forms/CategorySelect";
import { ImageField } from "@/components/forms/ImageField";
import {
  EVENT_FEATURE_GROUPS,
  EVENT_FREQUENCIES,
  EVENT_MODES,
  ONLINE_OPEN_SEATS,
} from "@/lib/eventOptions";
import { EventCategoryPicker } from "@/components/forms/EventCategoryPicker";
import { FormError } from "@/components/forms/FormError";
import {
  EventVenueFields,
  type VenueOption,
} from "@/components/forms/EventVenueFields";
import { EventPartnerPanel } from "@/components/forms/EventPartnerPanel";
import { WEBSITE_OFFER } from "@/lib/websiteOffer";
import { PhotoAlbumField } from "@/components/forms/PhotoAlbumField";
import { LiveStreamFields } from "@/components/forms/LiveStreamFields";
import { AskReferredByField } from "@/components/forms/AskReferredByField";
import { SpeakerRow } from "@/components/forms/SpeakerRow";
import type { EliteSpeakerMatch } from "@/lib/peopleLookup";
import {
  ClubEventFields,
  type ClubOption,
} from "@/components/forms/ClubEventFields";
import { DEFAULT_EVENT_ZONE, EVENT_TIME_ZONES } from "@/lib/time";

/** Suggested seat types; organisers can rename them to anything. */
const TIER_PRESETS = [
  "Early bird",
  "Standard",
  "Online seat",
  "VIP",
  "Couple",
  "Family",
  "Student",
  "Free RSVP",
];
const MAX_TIERS = TIER_PRESETS.length;

export function EventForm({
  categories,
  defaultCurrency,
  defaultCategory,
  defaultSubcategory,
  defaultCountry,
  venues,
  feePercent,
  feeWaived,
  clubs = [],
  defaultClub,
  defaultVenue,
  defaultHall,
}: {
  categories: CategoryOption[];
  defaultCurrency: string;
  defaultCategory?: string;
  defaultSubcategory?: string;
  defaultCountry: string;
  /** Venues already used on Godesi, offered as suggestions. */
  venues: VenueOption[];
  /** Godesi's service fee on paid tickets, as a percentage. */
  feePercent: number;
  /** True when this organiser's plan means Godesi takes nothing. */
  feeWaived: boolean;
  /** Clubs this organiser runs, offered as the event's home. */
  clubs?: ClubOption[];
  defaultClub?: string;
  defaultVenue?: string;
  defaultHall?: string;
}) {
  const [state, formAction] = useFormState(createEventAction, emptyState);
  const [mode, setMode] = useState<string>("OFFLINE");
  const [frequency, setFrequency] = useState<string>("ONE_TIME");
  const [speakers, setSpeakers] = useState<
    { key: number; elite?: EliteSpeakerMatch; eliteId?: string }[]
  >([{ key: 0 }]);
  const [suggestedElite, setSuggestedElite] = useState<EliteSpeakerMatch[]>([]);
  const [sessions, setSessions] = useState([0]);
  const [tiers, setTiers] = useState([0, 1, 2]);
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const [price, setPrice] = useState(0);
  // Online-only events skip everything about a physical room and seats.
  const online = mode === "ONLINE";
  const initialVenueKey = (defaultVenue ?? "").trim().toLowerCase();
  const initialVenueMatch = initialVenueKey
    ? venues.find(
        (item) =>
          item.id === defaultVenue ||
          item.slug?.toLowerCase() === initialVenueKey ||
          item.name.toLowerCase() === initialVenueKey,
      )
    : undefined;
  const [eventCity, setEventCity] = useState(initialVenueMatch?.city ?? "");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ suggested: "1" });
        if (eventCity.trim()) params.set("city", eventCity.trim());
        const response = await fetch(`/api/people?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = (await response.json()) as {
          elite?: EliteSpeakerMatch[];
        };
        setSuggestedElite(data.elite ?? []);
      } catch {
        /* ignore aborted or offline fetch */
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [eventCity]);

  const addSuggestedSpeaker = (match: EliteSpeakerMatch) => {
    setSpeakers((rows) => [
      ...rows,
      { key: (rows.at(-1)?.key ?? 0) + 1, elite: match, eliteId: match.id },
    ]);
  };
  const addedEliteIds = new Set(
    speakers
      .map((row) => row.eliteId ?? row.elite?.id)
      .filter((id): id is string => Boolean(id)),
  );
  const availableSuggestions = suggestedElite.filter(
    (item) => !addedEliteIds.has(item.id),
  );

  const toggleCategory = (slug: string) =>
    setExtraCategories((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug],
    );

  return (
    <form action={formAction} name="event-form" className="space-y-4">
      <FormError>{state.error}</FormError>

      <Field
        label="Event title"
        hint="e.g. Diwali Mela 2026 — food stalls & live music"
      >
        <input name="title" required className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea name="description" rows={4} required className={inputClass} />
        <WriteHelper
          kind="event"
          target="description"
          fields={{
            title: "Event title",
            city: "City",
            venue: "Venue",
            startsAt: "Date and time",
          }}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <input name="date" type="date" required className={inputClass} />
        </Field>
        <Field label="Start time" hint="The time where your event happens">
          <input name="time" type="time" required className={inputClass} />
        </Field>
        <Field label="Times are in" hint="Your venue's own zone">
          <select
            name="timeZone"
            defaultValue={DEFAULT_EVENT_ZONE}
            className={inputClass}
          >
            {EVENT_TIME_ZONES.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="End time" hint="Optional — when it finishes">
          <input name="endTime" type="time" className={inputClass} />
        </Field>
        <Field
          label="End date"
          hint="Only for events that run over more than one day"
        >
          <input name="endDate" type="date" className={inputClass} />
        </Field>
        <EventCategoryPicker />
        <Field label="Event mode">
          <select
            name="mode"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
            className={inputClass}
          >
            {EVENT_MODES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.icon} {option.label}
              </option>
            ))}
          </select>
        </Field>
        <EventVenueFields
          venues={venues}
          online={online}
          initialVenue={defaultVenue}
          initialHall={defaultHall}
          onCityChange={setEventCity}
        />
        {online ? null : (
          <>
            <Field label="City">
              <input
                name="city"
                required
                defaultValue={initialVenueMatch?.city ?? ""}
                onChange={(event) => setEventCity(event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="State / province">
              <input
                name="state"
                required
                defaultValue={initialVenueMatch?.state ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Country">
              <input
                name="country"
                required
                defaultValue={initialVenueMatch?.country || defaultCountry}
                className={inputClass}
              />
            </Field>
          </>
        )}
        {mode === "OFFLINE" ? null : (
          <Field label="🔗 Join link" hint="Zoom, Meet or stream URL">
            <input
              name="onlineUrl"
              required={online}
              placeholder="https://zoom.us/j/…"
              className={`${inputClass} font-bold`}
            />
          </Field>
        )}
        <Field
          label="Event website"
          hint="Your own page or booking site — shown as a link, so no need to type it in the description"
        >
          <input
            name="websiteUrl"
            type="url"
            placeholder="https://www.example.org"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-slate-500">
            No website?{" "}
            <a
              href="/website"
              target="_blank"
              className="font-semibold text-indigo-600"
            >
              Our team builds custom websites from ${WEBSITE_OFFER.customPriceUsd}
            </a>
            .
          </p>
        </Field>
        <Field label="How often?">
          <select
            name="frequency"
            value={frequency}
            onChange={(event) => setFrequency(event.target.value)}
            className={inputClass}
          >
            {EVENT_FREQUENCIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        {frequency === "RECURRING" ? (
          <Field label="Repeats" hint="e.g. Every Sunday 10am">
            <input name="recurrence" className={inputClass} />
          </Field>
        ) : null}
        <CategorySelect
          categories={categories}
          required={false}
          label="Business directory category (optional)"
          subLabel="Business subcategory"
          defaultCategory={defaultCategory}
          defaultSubcategory={defaultSubcategory}
          businessHelpers={false}
        />
        <Field
          label="Tags"
          hint="Comma separated — e.g. garba, live music, family"
        >
          <input name="tags" className={inputClass} />
        </Field>
        <Field label="Ticket price" hint="Leave 0 for a free event">
          <input
            name="price"
            type="number"
            min={0}
            value={price}
            onChange={(event) => setPrice(Number(event.target.value) || 0)}
            className={inputClass}
          />
        </Field>
        <CurrencySelect defaultValue={defaultCurrency} />
        {online ? (
          <input type="hidden" name="seatsTotal" value={ONLINE_OPEN_SEATS} />
        ) : (
          <Field label="Capacity" hint="Total seats or spots available">
            <input
              name="seatsTotal"
              type="number"
              min={1}
              defaultValue={50}
              required
              className={inputClass}
            />
          </Field>
        )}
        <AskReferredByField />
        <ImageField
          name="imageUrl"
          label="Event banner"
          purpose="event"
          previewClassName="h-24 w-40 rounded-xl object-cover"
        />
        <Field
          label="Video link (YouTube or Vimeo)"
          hint="Optional — paste a link like https://youtu.be/abc123 and it plays on the page."
        >
          <input
            name="videoUrl"
            defaultValue={""}
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
        </Field>
        {online ? null : <LiveStreamFields />}
        <PhotoAlbumField hint="Photos from your last event? Paste a public Google Photos album link and Godesi shows a 3×3 gallery that opens the album." />
      </div>

      {online ? null : (
        <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <legend className="px-1 text-sm font-bold text-slate-900">
            What does your event offer?
          </legend>
          <p className="text-xs text-slate-500">
            Tick everything that applies — these become the filters people
            search with, like parking, food and family friendly.
          </p>
          {EVENT_FEATURE_GROUPS.map((group) => (
            <div key={group.key}>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {group.label}
              </p>
              <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
                {group.options.map((option) => (
                  <label
                    key={option.value}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      name="features"
                      value={option.value}
                      className="h-4 w-4"
                    />
                    <span>
                      {option.icon} {option.value}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      )}

      <EventPartnerPanel />

      <fieldset className="space-y-2 rounded-2xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-bold text-slate-900">
          Also list under (optional)
        </legend>
        <p className="text-xs text-slate-500">
          Tick every other category this event belongs to — it shows on all of
          them.
        </p>
        <div className="flex flex-wrap gap-2">
          {categories.map((item) => {
            const active = extraCategories.includes(item.slug);
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => toggleCategory(item.slug)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.icon} {item.name}
              </button>
            );
          })}
        </div>
        {extraCategories.map((slug) => (
          <input
            key={slug}
            type="hidden"
            name="extraCategorySlugs"
            value={slug}
          />
        ))}
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-bold text-slate-900">
          Speakers & guests (optional)
        </legend>
        <p className="text-xs text-slate-500">
          Type a name and we check whether they already have a godesi.com
          profile, so the event links to the real person. Opted-in GoDesi Elite
          speakers &amp; performers and well-known people are suggested too.
        </p>
        {availableSuggestions.length ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
              🎤 Suggested GoDesi Elite speakers &amp; performers
              {eventCity.trim() ? ` near ${eventCity.trim()}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {availableSuggestions.slice(0, 6).map((match) => (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => addSuggestedSpeaker(match)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm hover:border-amber-500 hover:bg-amber-50"
                  title={match.talentNote ?? match.talents.join(", ")}
                >
                  <span>+ {match.fullName}</span>
                  {match.talents[0] ? (
                    <span className="text-[11px] font-medium text-amber-800">
                      · {match.talents[0]}
                    </span>
                  ) : null}
                  {match.city ? (
                    <span className="text-[11px] text-slate-500">
                      ({match.city})
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {speakers.map((row) => (
          <SpeakerRow
            key={row.key}
            defaultName={row.elite?.fullName}
            defaultBio={row.elite?.talentNote ?? ""}
            defaultElite={row.elite ?? null}
            defaultEliteEntryId={row.elite?.id}
            city={eventCity}
            onEliteChange={(nextEliteId) =>
              setSpeakers((rows) =>
                rows.map((item) =>
                  item.key === row.key
                    ? { ...item, eliteId: nextEliteId }
                    : item,
                ),
              )
            }
            onRemove={
              speakers.length > 1
                ? () =>
                    setSpeakers((rows) =>
                      rows.filter((item) => item.key !== row.key),
                    )
                : undefined
            }
          />
        ))}
        <button
          type="button"
          onClick={() =>
            setSpeakers((rows) => [
              ...rows,
              { key: (rows.at(-1)?.key ?? 0) + 1 },
            ])
          }
          className="text-sm font-semibold text-indigo-600 hover:underline"
        >
          + Add another speaker
        </button>
      </fieldset>

      <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-bold text-slate-900">
          Agenda & stages (optional)
        </legend>
        <p className="text-xs text-slate-500">
          Add each session, talk or stage so attendees know the running order.
        </p>
        {sessions.map((row) => (
          <div key={row} className="grid gap-2 sm:grid-cols-5">
            <input
              name="sessionTitle"
              placeholder="Session title"
              className={`${inputClass} sm:col-span-2`}
              aria-label="Session title"
            />
            <input
              name="sessionStage"
              placeholder="Stage / room"
              className={inputClass}
              aria-label="Session stage"
            />
            <input
              name="sessionStart"
              type="time"
              className={inputClass}
              aria-label="Session start time"
            />
            <input
              name="sessionEnd"
              type="time"
              className={inputClass}
              aria-label="Session end time"
            />
            <input
              name="sessionSpeaker"
              placeholder="Speaker (optional)"
              className={`${inputClass} sm:col-span-5`}
              aria-label="Session speaker"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => setSessions((rows) => [...rows, rows.length])}
          className="text-sm font-semibold text-indigo-600 hover:underline"
        >
          + Add another session
        </button>
      </fieldset>

      {online ? null : (
        <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Ticket types (optional)
          </legend>
          <p className="text-xs text-slate-500">
            Add as many seat types as you sell — early bird, couple pass, VIP,
            an online seat for a hybrid event — each with its own price and
            quantity. Price 0 makes it a free RSVP seat, so you can take
            registrations and paid seats on the same event. Leave the block
            blank to sell every seat at the single price above. Connect your own
            Stripe account under{" "}
            <a
              href="/dashboard/payouts"
              className="font-semibold text-indigo-600"
            >
              Ticket payouts
            </a>{" "}
            and buyers pay you directly.
          </p>
          {tiers.map((row) => (
            <div key={row} className="grid gap-2 sm:grid-cols-3">
              <input
                name="tierName"
                defaultValue=""
                placeholder={`Name — e.g. ${TIER_PRESETS[row % MAX_TIERS]}`}
                className={inputClass}
                aria-label={`Ticket type ${row + 1} name`}
              />
              <input
                name="tierPrice"
                type="number"
                min={0}
                placeholder="Price"
                className={inputClass}
                aria-label={`Ticket type ${row + 1} price`}
              />
              <input
                name="tierSeats"
                type="number"
                min={1}
                placeholder="Seats"
                className={inputClass}
                aria-label={`Ticket type ${row + 1} seats`}
              />
            </div>
          ))}
          {tiers.length < MAX_TIERS ? (
            <button
              type="button"
              onClick={() => setTiers((rows) => [...rows, rows.length])}
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              + Add another ticket type
            </button>
          ) : null}
        </fieldset>
      )}

      <ClubEventFields
        clubs={clubs}
        defaultClub={defaultClub}
        currency={defaultCurrency}
        clubOnly={online}
      />

      {online && price === 0 ? null : (
        <fieldset className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            How ticket money reaches you
          </legend>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            <li>Buyers pay by card on Godesi and get a QR ticket instantly.</li>
            <li>
              Godesi collects the money and sends it to you after the event,
              minus the card processor&apos;s charge (Stripe/PayPal, roughly
              3%).
            </li>
            <li>
              {feeWaived ? (
                <span className="font-semibold text-emerald-700">
                  Your paid plan means Godesi takes no service fee — you keep
                  the rest.
                </span>
              ) : (
                <>
                  Godesi keeps a {feePercent}% service fee on the free plan.{" "}
                  <a href="/pricing" className="font-semibold text-indigo-600">
                    Paid members pay no Godesi fee.
                  </a>
                </>
              )}
            </li>
            <li>
              Refunds and attendee disputes are yours to decide — Godesi is not
              a party to the sale and does not hold your money in escrow.
            </li>
          </ul>
          <label className="flex items-start gap-2 font-semibold text-slate-800">
            <input
              type="checkbox"
              name="acceptPayoutTerms"
              required
              className="mt-0.5"
            />
            <span>I understand how ticket money and fees are handled.</span>
          </label>
        </fieldset>
      )}

      <fieldset className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
        <legend className="px-1 text-sm font-bold text-amber-900">
          Coupon or bonus (optional)
        </legend>
        <p className="text-xs text-amber-900">
          Offering something extra or a discount? Put it here instead of inside
          the description, and let people book with the ticket button — typing
          “call me to register” loses you the sale and hides your seats from
          search.
        </p>
        <Field
          label="Bonus included"
          hint="e.g. Parents get 2 free yoga classes"
        >
          <input
            name="bonusNote"
            maxLength={200}
            placeholder="What every attendee also gets"
            className={inputClass}
          />
        </Field>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            name="couponCode"
            placeholder="Coupon code — EARLYBIRD"
            className={inputClass}
            aria-label="Coupon code"
          />
          <input
            name="couponPercent"
            type="number"
            min={1}
            max={100}
            placeholder="% off"
            className={inputClass}
            aria-label="Coupon percent off"
          />
          <input
            name="couponMaxRedemptions"
            type="number"
            min={1}
            placeholder="Max uses (optional)"
            className={inputClass}
            aria-label="Coupon maximum redemptions"
          />
        </div>
      </fieldset>

      <SubmitButton pendingLabel="Publishing...">Publish event</SubmitButton>
    </form>
  );
}
