"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { createChatterPostAction } from "@/app/actions/chatter";
import { emptyState } from "@/lib/actions";
import {
  CHATTER_LANGUAGES,
  CHATTER_MAX,
  CHATTER_TOPICS,
} from "@/lib/chatterConstants";
import { SubmitButton } from "@/components/SubmitButton";
import { inputClass } from "@/components/ui";

/**
 * New post, a reply when `parentId` is given (topic and city follow the post),
 * or a comment under an event page when `eventId` is given.
 */
export function ChatterComposer({
  parentId,
  eventId,
  defaultCity,
  defaultTopic,
  uploads,
  stayOn,
  profileUserId,
  placeholder,
}: {
  parentId?: string;
  eventId?: string;
  defaultCity?: string | null;
  defaultTopic?: string;
  uploads: boolean;
  /** Posting from a member profile: stay on that page (e.g. "/harsan-singh"). */
  stayOn?: string;
  /** Posting on someone else's profile wall. */
  profileUserId?: string;
  placeholder?: string;
}) {
  const [state, formAction] = useFormState(createChatterPostAction, emptyState);
  const [length, setLength] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const short = Boolean(parentId || eventId || stayOn);

  useEffect(() => {
    if (state.success) {
      form.current?.reset();
      setLength(0);
    }
  }, [state]);

  return (
    <form ref={form} action={formAction} className="space-y-3">
      {parentId ? (
        <input type="hidden" name="parentId" value={parentId} />
      ) : null}
      {eventId ? <input type="hidden" name="eventId" value={eventId} /> : null}
      {stayOn ? <input type="hidden" name="stay" value={stayOn} /> : null}
      {profileUserId ? (
        <input type="hidden" name="profileUserId" value={profileUserId} />
      ) : null}
      <textarea
        name="body"
        required
        rows={short ? 2 : 3}
        maxLength={CHATTER_MAX}
        onChange={(event) => setLength(event.target.value.length)}
        placeholder={
          placeholder ??
          (parentId
            ? "Write a reply…"
            : eventId
              ? "Ask a question, or tell people you're going…"
              : "What's on your mind? Add #words so others can find it.")
        }
        aria-label={
          parentId ? "Your reply" : eventId ? "Your comment" : "Your post"
        }
        className={`${inputClass} resize-y`}
      />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {short ? null : (
          <>
            <select
              name="topic"
              defaultValue={defaultTopic ?? "general"}
              aria-label="Topic"
              className="rounded-lg border border-slate-300 px-2 py-1.5"
            >
              {CHATTER_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.emoji} {topic.label}
                </option>
              ))}
            </select>
            <input
              name="city"
              defaultValue={defaultCity ?? ""}
              maxLength={60}
              placeholder="City (optional)"
              aria-label="City"
              className="w-36 rounded-lg border border-slate-300 px-2 py-1.5"
            />
          </>
        )}
        <select
          name="language"
          defaultValue="en"
          aria-label="Language"
          className="rounded-lg border border-slate-300 px-2 py-1.5"
        >
          {CHATTER_LANGUAGES.map((language) => (
            <option key={language.code} value={language.code}>
              {language.label}
            </option>
          ))}
        </select>
        {uploads ? (
          <label className="cursor-pointer rounded-lg border border-slate-300 px-2 py-1.5 text-slate-600 hover:bg-slate-50">
            📷 Photo
            <input
              type="file"
              name="photo"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
            />
          </label>
        ) : null}
        <span
          className={`ml-auto text-xs ${length > CHATTER_MAX - 30 ? "text-rose-600" : "text-slate-400"}`}
        >
          {length}/{CHATTER_MAX}
        </span>
        <SubmitButton pendingLabel="Posting…">
          {parentId ? "Reply" : eventId ? "Comment" : "Post"}
        </SubmitButton>
      </div>
      {state.error ? (
        <p className="text-sm text-rose-600">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-emerald-700">{state.success}</p>
      ) : null}
    </form>
  );
}
