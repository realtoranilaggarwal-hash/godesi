import type { Metadata } from "next";
import Link from "next/link";
import { WhyGodesi } from "@/components/WhyGodesi";
import { AboutGodesi } from "@/components/AboutGodesi";
import { LinkButton } from "@/components/ui";

const PITCH_VIDEO_ID = "yXgw3pqJIl4";
const PITCH_VIDEO_TITLE =
  "Business dreamers and professionals: join GoDesi.com";

export const metadata: Metadata = {
  title: "Why list your business on Godesi?",
  description:
    "Free digital business card, QR code, WhatsApp enquiries, buyer requirements, events and advertising — everything Godesi gives a desi business.",
  alternates: { canonical: "/why-list" },
  openGraph: {
    title: "Why list your business on Godesi?",
    description:
      "Watch: if you are a business dreamer or professional, join GoDesi.com. List your business free.",
    images: [`https://i.ytimg.com/vi/${PITCH_VIDEO_ID}/hqdefault.jpg`],
  },
};

export default function WhyListPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
        Why list your business on Godesi?
      </h1>
      <section className="flex flex-col items-center gap-5 rounded-3xl border border-indigo-200 bg-indigo-50 p-5 sm:flex-row sm:items-start sm:p-7">
        <div className="w-full max-w-[280px] shrink-0 overflow-hidden rounded-2xl bg-black shadow">
          <div className="relative aspect-[9/16]">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${PITCH_VIDEO_ID}`}
              title={PITCH_VIDEO_TITLE}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        </div>
        <div className="space-y-3 text-center sm:text-left">
          <h2 className="text-lg font-black text-slate-900 sm:text-xl">
            Dreaming of your own business? Watch this first.
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Whether you run a business, want to start one or work as a professional,
            GoDesi.com puts you in front of the desi community: a free business page,
            buyer requirements, events and advertising, all in one place.
          </p>
          <LinkButton href="/signup?role=business">List my business free</LinkButton>
          <p className="text-xs text-slate-500">
            <a
              href={`https://www.youtube.com/shorts/${PITCH_VIDEO_ID}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-600 hover:underline"
            >
              Watch on YouTube
            </a>
          </p>
        </div>
      </section>
      <AboutGodesi />
      <WhyGodesi />
      <div className="flex flex-wrap items-center gap-3">
        <LinkButton href="/signup?role=business">List my business free</LinkButton>
        <Link href="/pricing" className="text-sm font-semibold text-indigo-600 hover:underline">
          See plans and pricing →
        </Link>
      </div>
    </div>
  );
}
