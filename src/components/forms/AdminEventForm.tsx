"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import {
  adminUpdateEventAction,
  organiserUpdateEventAction,
} from "@/app/actions/admin";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { CurrencySelect } from "@/components/forms/CurrencySelect";
import { SubmitButton } from "@/components/SubmitButton";
import { CategorySelect, type CategoryOption } from "@/components/forms/CategorySelect";
import { ImageField } from "@/components/forms/ImageField";
import { PhotoAlbumField } from "@/components/forms/PhotoAlbumField";
import { FormError } from "@/components/forms/FormError";
import { EVENT_MODES } from "@/lib/eventOptions";
import { EventCategoryPicker } from "@/components/forms/EventCategoryPicker";
import { EVENT_TIME_ZONES } from "@/lib/time";
import { FormSuccess } from "@/components/forms/FormSuccess";
import type { VenueOption } from "@/components/forms/EventVenueFields";
import { LiveStreamFields } from "@/components/forms/LiveStreamFields";
import { AskReferredByField } from "@/components/forms/AskReferredByField";
import { SpeakerRow } from "@/components/forms/SpeakerRow";
import type { SpeakerDefaults } from "@/lib/eventSpeakers";

const OTHER_HALL = "__other__";

export type AdminEventValues = {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  endDate: string;
  endTime: string;
  timeZone: string;
  venue: string;
  hallName: string;
  hallCapacity: number | null;
  venueUrl: string;
  city: string;
  frequency: "ONE_TIME" | "RECURRING";
  recurrence: string;
  categorySlug: string;
  subcategorySlug: string;
  mode: "OFFLINE" | "ONLINE" | "HYBRID";
  onlineUrl: string;
  genres: string[];
  languages: string[];
  websiteUrl: string;
  price: number;
  currency: string;
  seatsTotal: number;
  seatsBooked: number;
  imageUrl: string;
  videoUrl: string;
  liveUrl: string;
  liveTicketOnly: boolean;
  askReferredBy: boolean;
  albumUrl: string;
  featured: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  speakers: SpeakerDefaults[];
};

export function AdminEventForm({
  event,
  categories,
  venues,
  staff = true,
  ticketTypeCount = 0,
  ticketTypesHref = "#ticket-types",
}: {
  event: AdminEventValues;
  categories: CategoryOption[];
  venues: VenueOption[];
  /** Off for the organiser's own edit page: no featured or status controls. */
  staff?: boolean;
  /** Number of non-sponsor ticket tiers on this event. */
  ticketTypeCount?: number;
  /** Link to the Ticket types editor below (or /dashboard/tickets for organisers). */
  ticketTypesHref?: string;
}) {
  const [state, formAction] = useFormState(
    staff ? adminUpdateEventAction : organiserUpdateEventAction,
    emptyState,
  );
  const [mode, setMode] = useState<string>(event.mode);
  const [venue, setVenue] = useState(event.venue);
  const [venueUrl, setVenueUrl] = useState(event.venueUrl);
  const [city, setCity] = useState(event.city);
  const [hallName, setHallName] = useState(event.hallName);
  const [pickedId, setPickedId] = useState(
    venues.find(
      (item) =>
        item.name.toLowerCase() === event.venue.trim().toLowerCase() &&
        item.city.toLowerCase() === event.city.trim().toLowerCase(),
    )?.id ?? "",
  );
  const pickedVenue = venues.find((item) => item.id === pickedId);
  const matchedHall = pickedVenue?.halls.find(
    (h) => h.toLowerCase() === hallName.trim().toLowerCase(),
  );
  const [customHallMode, setCustomHallMode] = useState(
    Boolean(hallName.trim() && pickedVenue?.halls.length && !matchedHall),
  );
  const cities = Array.from(new Set(venues.map((item) => item.city))).sort();
  const pickVenue = (id: string) => {
    setPickedId(id);
    const picked = venues.find((item) => item.id === id);
    if (!picked) return;
    setVenue(picked.name);
    setCity(picked.city);
    setVenueUrl(picked.website ?? "");
    // The hall belonged to the previous venue.
    if (id !== pickedId) {
      setHallName("");
      setCustomHallMode(false);
    }
  };
  const pickHall = (value: string) => {
    if (value === OTHER_HALL) {
      setCustomHallMode(true);
      setHallName("");
      return;
    }
    setCustomHallMode(false);
    setHallName(value);
  };
  // Rows below event.speakers.length are the saved speakers; later ones are new.
  const [speakerRows, setSpeakerRows] = useState(() =>
    event.speakers.length ? event.speakers.map((_, index) => index) : [0],
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={event.id} />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="text-xs font-semibold text-slate-600">
          Make your changes below and save anytime.
        </span>
        <SubmitButton>Save event</SubmitButton>
      </div>
      <FormError>{state.error}</FormError>
      <FormSuccess>{state.success}</FormSuccess>

      <Field label="Event title">
        <input name="title" defaultValue={event.title} required className={inputClass} />
      </Field>
      <Field label="Description">
        <textarea
          name="description"
          rows={4}
          defaultValue={event.description}
          required
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <input
            name="date"
            type="date"
            defaultValue={event.date}
            required
            className={inputClass}
          />
        </Field>
        <Field label="Start time" hint="The time where the event happens">
          <input
            name="time"
            type="time"
            defaultValue={event.time}
            required
            className={inputClass}
          />
        </Field>
        <Field
          label="Times are in"
          hint="The venue's own zone — shown to everyone as that"
        >
          <select
            name="timeZone"
            defaultValue={event.timeZone}
            className={inputClass}
          >
            {EVENT_TIME_ZONES.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="End date" hint="Optional — for events that run past midnight or over days">
          <input
            name="endDate"
            type="date"
            defaultValue={event.endDate}
            className={inputClass}
          />
        </Field>
        <Field label="End time" hint="Optional — shown as “7:00 pm – 11:00 pm”">
          <input
            name="endTime"
            type="time"
            defaultValue={event.endTime}
            className={inputClass}
          />
        </Field>
        {mode === "ONLINE" ? (
          <>
            <input type="hidden" name="venue" value="Online" />
            <input type="hidden" name="city" value="Online" />
          </>
        ) : (
          <>
            <Field
              label="Pick a venue on Godesi"
              hint="Fills the venue, city and website below; or type a new venue by hand"
            >
              <select
                value={pickedId}
                onChange={(e) => pickVenue(e.target.value)}
                className={inputClass}
                aria-label="Venue on Godesi"
              >
                <option value="">Choose a saved venue…</option>
                {cities.map((c) => (
                  <optgroup key={c} label={c}>
                    {venues
                      .filter((item) => item.city === c)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="Venue" hint="New venues are saved to /venues for other organisers">
              <input
                name="venue"
                value={venue}
                onChange={(e) => {
                  const next = e.target.value;
                  setVenue(next);
                  if (
                    pickedVenue &&
                    next.trim().toLowerCase() !== pickedVenue.name.toLowerCase()
                  ) {
                    setPickedId("");
                    setCustomHallMode(false);
                  }
                }}
                required
                className={inputClass}
              />
            </Field>
            {pickedVenue?.halls.length ? (
              <Field
                label="Hall / room"
                hint={`Pick a saved hall at ${pickedVenue.name} or choose Other`}
              >
                <select
                  value={customHallMode ? OTHER_HALL : (matchedHall ?? "")}
                  onChange={(e) => pickHall(e.target.value)}
                  className={inputClass}
                  aria-label="Hall / room"
                >
                  <option value="">Choose a hall…</option>
                  {pickedVenue.halls.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                  <option value={OTHER_HALL}>Other hall (type custom)</option>
                </select>
                {customHallMode ? (
                  <input
                    name="hallName"
                    value={hallName}
                    onChange={(e) => setHallName(e.target.value)}
                    placeholder="Hall name"
                    aria-label="Other hall name"
                    className={`${inputClass} mt-2`}
                  />
                ) : (
                  <input type="hidden" name="hallName" value={hallName} />
                )}
              </Field>
            ) : (
              <Field label="Hall / room" hint="Which hall inside the venue, e.g. Crystal Hall">
                <input
                  name="hallName"
                  value={hallName}
                  onChange={(e) => setHallName(e.target.value)}
                  className={inputClass}
                />
              </Field>
            )}
            <Field label="Hall capacity" hint="How many people it holds — leave blank if unknown">
              <input
                name="hallCapacity"
                type="number"
                min={0}
                defaultValue={event.hallCapacity ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Hall or venue website" hint="Optional — link to the venue's own page">
              <input
                name="venueUrl"
                value={venueUrl}
                onChange={(e) => setVenueUrl(e.target.value)}
                placeholder="https://royalalbertspalace.com"
                className={inputClass}
              />
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-indigo-600">
                <a
                  href={`/venues?${new URLSearchParams({
                    ...(venue.trim() || hallName.trim()
                      ? { q: venue.trim() || hallName.trim() }
                      : {}),
                    ...(city.trim() ? { city: city.trim() } : {}),
                  }).toString()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  🔍 Search venue pages ↗
                </a>
                {staff ? (
                  <>
                    <a
                      href={`/admin/website${
                        venue.trim() || hallName.trim()
                          ? `?q=${encodeURIComponent(venue.trim() || hallName.trim())}`
                          : ""
                      }`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      🌐 Search built websites ↗
                    </a>
                    {venue.trim() &&
                    hallName.trim() &&
                    hallName.trim().toLowerCase() !== venue.trim().toLowerCase() ? (
                      <a
                        href={`/admin/website?q=${encodeURIComponent(hallName.trim())}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        🏛️ Search hall website ↗
                      </a>
                    ) : null}
                  </>
                ) : null}
              </div>
            </Field>
            <Field label="City">
              <input
                name="city"
                value={city}
                onChange={(e) => {
                  const next = e.target.value;
                  setCity(next);
                  if (
                    pickedVenue &&
                    next.trim().toLowerCase() !== pickedVenue.city.toLowerCase()
                  ) {
                    setPickedId("");
                    setCustomHallMode(false);
                  }
                }}
                required
                className={inputClass}
              />
            </Field>
          </>
        )}
        <Field label="Repeats">
          <select
            name="frequency"
            defaultValue={event.frequency}
            className={inputClass}
          >
            <option value="ONE_TIME">One-time event</option>
            <option value="RECURRING">Repeats</option>
          </select>
        </Field>
        <Field
          label="How often it repeats"
          hint="Plain English, e.g. “Every Sunday 10am” — only used when it repeats"
        >
          <input
            name="recurrence"
            defaultValue={event.recurrence}
            placeholder="Every Sunday 10am"
            className={inputClass}
          />
        </Field>
        <CategorySelect
          categories={categories}
          required={false}
          label="Business directory category (optional)"
          subLabel="Business subcategory"
          defaultCategory={event.categorySlug}
          defaultSubcategory={event.subcategorySlug}
        />
        <EventCategoryPicker
          defaultCategories={event.genres}
          defaultLanguages={event.languages}
        />
        <Field label="Event mode" hint="Hybrid means the hall and a stream">
          <select
            name="mode"
            value={mode}
            onChange={(change) => setMode(change.target.value)}
            className={inputClass}
          >
            {EVENT_MODES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.icon} {option.label}
              </option>
            ))}
          </select>
        </Field>
        {mode === "OFFLINE" ? null : (
          <Field
            label="Join link"
            hint="Zoom, Meet or stream URL — only ticket holders and staff see it"
          >
            <input
              name="onlineUrl"
              defaultValue={event.onlineUrl}
              placeholder="https://zoom.us/j/…"
              className={inputClass}
            />
          </Field>
        )}
        <Field
          label="Website or booking link"
          hint="Optional — shown as a button on the event page."
        >
          <input
            name="websiteUrl"
            defaultValue={event.websiteUrl}
            placeholder="https://www.iacfnj.org"
            className={inputClass}
          />
        </Field>
        {ticketTypeCount > 0 ? (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-sm text-slate-700">
            <input type="hidden" name="price" value={event.price} />
            <p className="font-semibold text-slate-900">
              Ticket pricing ({ticketTypeCount}{" "}
              {ticketTypeCount === 1 ? "ticket type" : "ticket types"})
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Checkout uses the ticket {ticketTypeCount === 1 ? "type" : "types"} in Ticket types instead of
              this single price box.{" "}
              <a
                href={ticketTypesHref}
                className="font-semibold text-indigo-700 underline hover:text-indigo-900"
              >
                Manage ticket types &amp; prices →
              </a>
            </p>
          </div>
        ) : (
          <Field
            label="Ticket price (single ticket only)"
            hint="Use this only if you have 1 ticket (0 = free). Have more than 1 ticket type? Add them in Ticket types."
          >
            <input
              name="price"
              type="number"
              min={0}
              defaultValue={event.price}
              className={inputClass}
            />
            <a
              href={ticketTypesHref}
              className="mt-1 inline-block text-xs font-semibold text-indigo-600 hover:underline"
            >
              Add multiple ticket types →
            </a>
          </Field>
        )}
        <CurrencySelect defaultValue={event.currency} />
        <Field label="Seats available" hint={`${event.seatsBooked} already booked`}>
          <input
            name="seatsTotal"
            type="number"
            min={Math.max(event.seatsBooked, 1)}
            defaultValue={event.seatsTotal}
            required
            className={inputClass}
          />
        </Field>
        <ImageField
          name="imageUrl"
          label="Event banner"
          purpose="event"
          defaultValue={event.imageUrl}
          previewClassName="h-24 w-40 rounded-xl object-cover"
        />
        <Field
          label="Video link (YouTube or Vimeo)"
          hint="Optional — paste a link like https://youtu.be/abc123 and it plays on the page."
        >
          <input
            name="videoUrl"
            defaultValue={event.videoUrl}
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
        </Field>
        <LiveStreamFields
          liveUrl={event.liveUrl}
          ticketOnly={event.liveTicketOnly}
        />
        <AskReferredByField defaultChecked={event.askReferredBy} />
        <div className="sm:col-span-2">
          <PhotoAlbumField
            defaultValue={event.albumUrl}
            hint="Paste a public Google Photos album link and the event page shows a 3×3 gallery that opens the album."
          />
        </div>
        {staff ? (
          <>
            <Field
              label="Feature this event"
              hint="Pins it to the featured strip at the top of /events, ahead of paid plans."
            >
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  name="featured"
                  defaultChecked={event.featured}
                  className="h-4 w-4"
                />
                Show in featured events
              </label>
            </Field>
            <Field label="Status">
              <select name="status" defaultValue={event.status} className={inputClass}>
                <option value="APPROVED">Approved (public)</option>
                <option value="PENDING">Pending review</option>
                <option value="REJECTED">Rejected (hidden)</option>
              </select>
            </Field>
          </>
        ) : null}
      </div>

      <details className="group rounded-2xl border border-slate-200 p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-slate-900">
          <span>
            Speakers &amp; guests (optional)
            {event.speakers.length > 0 ? (
              <span className="ml-2 font-normal text-slate-500">
                ({event.speakers.length} saved)
              </span>
            ) : null}
          </span>
          <span className="text-xs font-semibold text-indigo-600 group-open:hidden">
            Show ▾
          </span>
          <span className="hidden text-xs font-semibold text-indigo-600 group-open:inline">
            Hide ▴
          </span>
        </summary>
        <div className="mt-3 space-y-3">
          <input type="hidden" name="speakersEdited" value="1" />
          <p className="text-xs text-slate-500">
            Type a person or GoDesi business name (e.g. photographer, DJ, singer)
            to link their godesi.com profile or business page. Clear a name or
            press Remove to take them off.
          </p>
          {speakerRows.map((row) => {
            const saved = event.speakers[row];
            return (
              <SpeakerRow
                key={row}
                defaultName={saved?.name}
                defaultBio={saved?.bio}
                defaultPhotoUrl={saved?.photoUrl}
                defaultProfile={saved?.profile ?? null}
                defaultBusiness={saved?.business ?? null}
                defaultElite={saved?.elite ?? null}
                defaultEliteEntryId={saved?.eliteEntryId}
                city={event.city}
                onRemove={() =>
                  setSpeakerRows((rows) => rows.filter((item) => item !== row))
                }
              />
            );
          })}
          <button
            type="button"
            onClick={() =>
              setSpeakerRows((rows) => [
                ...rows,
                Math.max(event.speakers.length - 1, ...rows) + 1,
              ])
            }
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            + Add another speaker
          </button>
        </div>
      </details>

      <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
        <div className="min-w-0 flex-1">
          <FormError>{state.error}</FormError>
          <FormSuccess>{state.success}</FormSuccess>
          {!state.error && !state.success ? (
            <span className="text-xs font-medium text-slate-600">
              Changes to event details &amp; speakers save here.
            </span>
          ) : null}
        </div>
        <SubmitButton>Save event</SubmitButton>
      </div>
    </form>
  );
}
