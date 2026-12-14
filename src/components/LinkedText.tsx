import Link from "next/link";
import type { ReactNode } from "react";
import { interlinkText } from "@/lib/interlinks";

const HASHTAG_PATTERN = /(?<![\w/&=:;])#([A-Za-z][A-Za-z0-9_-]{1,39})/g;
const ADDRESS = /[/@=]|:\/\/|www\.|\w\.\w/i;

function inAddress(text: string, start: number, end: number) {
  const before = text.slice(0, start).match(/\S*$/)?.[0] ?? "";
  const after = (text.slice(end).match(/^\S*/)?.[0] ?? "").replace(/[.,!?;:)\]"']+$/, "");
  return ADDRESS.test(before + text.slice(start, end) + after);
}

const linkClass =
  "font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:decoration-indigo-700";

function linkHashtags(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of Array.from(text.matchAll(HASHTAG_PATTERN))) {
    const start = match.index ?? 0;
    const full = match[0];
    const word = match[1];
    if (inAddress(text, start, start + full.length)) continue;
    if (start > last) nodes.push(text.slice(last, start));
    nodes.push(
      <Link
        key={`${keyPrefix}-h-${start}`}
        href={`/events?tag=${encodeURIComponent(word)}`}
        className={linkClass}
      >
        {full}
      </Link>,
    );
    last = start + full.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Member-written text with known words and #hashtags linked to GoDesi pages. */
export function LinkedText({
  text,
  exclude,
}: {
  text: string;
  exclude?: (string | null | undefined)[];
}) {
  return (
    <>
      {interlinkText(text, { exclude }).map((part, index) =>
        typeof part === "string" ? (
          <span key={index}>{linkHashtags(part, String(index))}</span>
        ) : (
          <Link key={index} href={part.href} className={linkClass}>
            {part.text}
          </Link>
        ),
      )}
    </>
  );
}
