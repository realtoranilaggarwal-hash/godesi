"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState } from "react-dom";
import { savePersonalProfileAction } from "@/app/actions/profile";
import { emptyState } from "@/lib/actions";
import { Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { WriteHelper } from "@/components/WriteHelper";
import { ImageDropzone } from "@/components/ImageDropzone";
import { PERSONAL_SOCIALS } from "@/lib/personalProfile";
import { AlumniFields } from "@/components/forms/AlumniFields";
import type { AlumniEntry } from "@/lib/alumni";
import { FormError } from "@/components/forms/FormError";
import { PhoneInput } from "@/components/forms/PhoneInput";
import { PlaylistField } from "@/components/forms/PlaylistField";
import { MEDIA_UPGRADE_HREF, MEDIA_UPGRADE_PRICE_USD } from "@/lib/plans";
import { BIRTH_MONTHS } from "@/lib/birthMonthProfile";
import { DIAL_CODE_HINT } from "@/lib/dialCodes";
import { FormSuccess } from "@/components/forms/FormSuccess";

export type PersonalProfileValues = {
  name: string;
  username: string;
  bio: string | null;
  location: string | null;
  avatarUrl: string | null;
  headline: string | null;
  lookingFor: string | null;
  education: string | null;
  experience: string | null;
  skills: string[];
  languages: string[];
  videoUrls: string[];
  playlistUrl: string | null;
  googlePhotosUrl: string | null;
  birthMonth: string | null;
  bornIn: string | null;
  rssFeedUrl: string | null;
  openToWork: boolean;
  personalProfileHidden: boolean;
  whatsappNumber: string | null;
  socials: Record<string, string | null>;
  alumni: AlumniEntry[];
};

export function PersonalProfileForm({
  profile,
  suggestedUsername,
  playlistVideoLimit = null,
}: {
  profile: PersonalProfileValues;
  suggestedUsername: string;
  /** Free plan: the newest videos shown from the playlist; null shows it all. */
  playlistVideoLimit?: number | null;
}) {
  const [state, formAction] = useFormState(
    savePersonalProfileAction,
    emptyState,
  );
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? "");

  return (
    <form action={formAction} className="space-y-4">
      <FormError>{state.error}</FormError>
      <label className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900">
        <input
          type="checkbox"
          name="showPersonalProfile"
          defaultChecked={!profile.personalProfileHidden}
          className="mt-0.5 h-5 w-5 shrink-0"
        />
        <span>
          <strong>👤 Show my personal profile on GoDesi</strong>
          <span className="mt-0.5 block">
            Untick to hide it and show only your business. Good if you work a
            job and run a business on the side, or just want to stay private.
            Your business card, posts and events stay up, and you can switch it
            back on anytime.
          </span>
        </span>
      </label>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        🙋 <strong>This is your personal profile</strong> — a page about you as
        a person. Use your own name and photo here. Have a shop, business or
        service? Make a separate{" "}
        <a href="/dashboard/profile" className="font-semibold underline">
          free business card
        </a>{" "}
        for it.
      </p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-col items-center gap-2">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt="Your profile photo"
              className="h-24 w-24 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 via-rose-500 to-fuchsia-600 text-3xl font-black text-white">
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          {avatarUrl ? (
            <button
              type="button"
              onClick={() => setAvatarUrl("")}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Remove photo
            </button>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="w-44">
            <ImageDropzone
              purpose="avatar"
              square
              label="Upload a square photo of you"
              hint="A photo of you; your business logo goes on your business card. Square, e.g. 500 × 500"
              onUploaded={setAvatarUrl}
            />
          </div>
        </div>
      </div>
      <input type="hidden" name="avatarUrl" value={avatarUrl} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name">
          <input
            name="name"
            defaultValue={profile.name}
            required
            className={inputClass}
          />
        </Field>
        <Field
          label="Username"
          hint="Your profile lives at godesi.com/username"
        >
          <input
            name="username"
            defaultValue={profile.username || suggestedUsername}
            required
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Current city &amp; state"
          hint="City, state or country — we show local facts on your profile"
        >
          <input
            name="location"
            placeholder="e.g. Edison, NJ"
            defaultValue={profile.location ?? ""}
            className={inputClass}
          />
        </Field>
        <Field
          label="🗺️ Where were you born / Hometown"
          hint="City or state — unlocks interesting heritage & state facts on your profile"
        >
          <input
            name="bornIn"
            maxLength={120}
            placeholder="e.g. Punjab, Gujarat, Mumbai, or Jersey City, NJ"
            defaultValue={profile.bornIn ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="Headline"
        hint="One line under your name — e.g. Wedding photographer & drone pilot, Toronto"
      >
        <input
          name="headline"
          maxLength={120}
          defaultValue={profile.headline ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="About me"
        hint="A couple of lines about you — max 500 characters"
      >
        <textarea
          name="bio"
          rows={4}
          defaultValue={profile.bio ?? ""}
          className={inputClass}
        />
        <WriteHelper
          kind="profile"
          target="bio"
          photoTarget={false}
          fields={{
            headline: "Headline",
            location: "City",
            lookingFor: "Looking for",
          }}
        />
      </Field>

      <Field
        label="What I am looking for"
        hint="Clients, a job, partners, a mentor, a room, community — say it plainly"
      >
        <textarea
          name="lookingFor"
          rows={3}
          maxLength={500}
          defaultValue={profile.lookingFor ?? ""}
          className={inputClass}
        />
      </Field>

      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <input
          type="checkbox"
          name="openToWork"
          defaultChecked={profile.openToWork}
          className="h-4 w-4"
        />
        Show an &ldquo;open to work / available for projects&rdquo; badge
      </label>

      <AlumniFields defaults={profile.alumni} />

      <Field
        label="Other education"
        hint="Certificates, workshops or anything else — one per line"
      >
        <textarea
          name="education"
          rows={2}
          maxLength={800}
          defaultValue={profile.education ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Work & achievements"
        hint="Roles, projects, awards — one per line"
      >
        <textarea
          name="experience"
          rows={4}
          maxLength={1200}
          defaultValue={profile.experience ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Skills & interests" hint="Comma separated">
          <input
            name="skills"
            defaultValue={profile.skills.join(", ")}
            className={inputClass}
          />
        </Field>
        <Field label="Languages" hint="Comma separated">
          <input
            name="languages"
            defaultValue={profile.languages.join(", ")}
            className={inputClass}
          />
        </Field>
      </div>

      <Field
        label="🎂 Birth month (optional — unlocks your personality & daily horoscope)"
        hint="Pick your birth month so your profile automatically shows your nature & updated daily horoscope."
      >
        <select
          id="birth-month"
          name="birthMonth"
          defaultValue={profile.birthMonth ?? ""}
          className={inputClass}
        >
          <option value="">Select your birth month…</option>
          {BIRTH_MONTHS.map((month) => (
            <option key={month} value={month}>
              {month}
            </option>
          ))}
        </select>
      </Field>

      <PlaylistField
        defaultValue={profile.playlistUrl ?? ""}
        hint={
          playlistVideoLimit !== null ? (
            <>
              The Free plan shows the {playlistVideoLimit} newest videos from
              your playlist.{" "}
              <Link
                href={MEDIA_UPGRADE_HREF}
                className="font-semibold text-indigo-700 underline"
              >
                Upgrade to Pro / Featured (${MEDIA_UPGRADE_PRICE_USD}/yr) to
                show your full YouTube playlist &amp; Google Photos album →
              </Link>
            </>
          ) : undefined
        }
      />

      <Field
        label="📸 Google Photos album link"
        hint={
          playlistVideoLimit !== null ? (
            <>
              Share a public Google Photos album link (e.g.{" "}
              <code>https://photos.app.goo.gl/...</code>).{" "}
              <Link
                href={MEDIA_UPGRADE_HREF}
                className="font-semibold text-indigo-700 underline"
              >
                Upgrade to Pro to display your live photo gallery on your
                profile →
              </Link>
            </>
          ) : (
            "Paste a shared Google Photos album link (e.g. https://photos.app.goo.gl/...) to show your live photo gallery on your profile."
          )
        }
      >
        <input
          name="googlePhotosUrl"
          type="url"
          placeholder="https://photos.app.goo.gl/..."
          defaultValue={profile.googlePhotosUrl ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="📡 Vlog / Blog / Podcast RSS Feed (optional)"
        hint="Paste an https:// RSS or Atom feed (Substack, Medium, WordPress, podcast, or YouTube feed) — GoDesi automatically pulls your latest posts/vlogs onto your profile."
      >
        <input
          name="rssFeedUrl"
          type="url"
          placeholder="https://yourblog.substack.com/feed"
          defaultValue={profile.rssFeedUrl ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Videos"
        hint="YouTube or Vimeo links, one per line — up to 3 play on your profile"
      >
        <textarea
          name="videoUrls"
          rows={3}
          defaultValue={profile.videoUrls.join("\n")}
          className={inputClass}
        />
      </Field>

      <Field
        label="WhatsApp number"
        hint={`Optional — shows a chat button. Leave empty to keep it private. ${DIAL_CODE_HINT}`}
      >
        <PhoneInput
          name="whatsappNumber"
          defaultValue={profile.whatsappNumber ?? ""}
        />
      </Field>

      <details className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-bold text-slate-800">
          Social links ({PERSONAL_SOCIALS.length} options)
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {PERSONAL_SOCIALS.map((social) => (
            <Field key={social.key} label={`${social.icon} ${social.label}`}>
              <input
                name={social.key}
                type="url"
                placeholder={social.placeholder}
                defaultValue={profile.socials[social.key] ?? ""}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
      </details>

      <FormSuccess>{state.success}</FormSuccess>
      <SubmitButton pendingLabel="Saving...">Save my profile</SubmitButton>
    </form>
  );
}
