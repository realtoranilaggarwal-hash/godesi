import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { playlistVideoLimit } from "@/lib/plans";
import { suggestUsername } from "@/lib/profiles";
import { PersonalProfileForm } from "@/components/forms/PersonalProfileForm";
import { PERSONAL_SOCIALS } from "@/lib/personalProfile";
import { Card } from "@/components/ui";
import { alumniFor } from "@/lib/alumniQueries";
import { EarnStrip } from "@/components/EarnStrip";
import { JoinGoalSteps } from "@/components/JoinGoalSteps";
import { pointValues, wallet } from "@/lib/rewardsQueries";
import { togglePersonalProfileVisibilityAction } from "@/app/actions/profile";
import { LifePartnerGuide } from "@/components/LifePartnerGuide";
import { BecomeEliteGuide } from "@/components/BecomeEliteGuide";
import { ProfileDidYouKnowBonus } from "@/components/ProfileDidYouKnowBonus";
import {
  extractBirthMonth,
  extractGooglePhotosUrl,
} from "@/lib/birthMonthProfile";
import { extractBornIn, extractRssFeedUrl } from "@/lib/placeFacts";
import { upcomingSinglesMingleEvents } from "@/lib/singlesEvents";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My profile" };

export default async function PersonalProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const suggested =
    user.username ?? (await suggestUsername(user.name, user.email));
  const wantsLifePartner = user.offerInterests.includes("life-partner");
  const [balance, points, business, singlesEvents, rishtaProfile, eliteEntry] =
    await Promise.all([
      wallet(user.id),
      pointValues(),
      db.business.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      }),
      wantsLifePartner ? upcomingSinglesMingleEvents(4) : Promise.resolve([]),
      wantsLifePartner
        ? db.rishtaProfile.findUnique({
            where: { userId: user.id },
            select: { id: true },
          })
        : Promise.resolve(null),
      db.eliteEntry.findFirst({
        where: { userId: user.id, status: "PUBLISHED" },
        orderBy: [{ rankCents: "desc" }, { publishedAt: "desc" }],
        select: { slug: true },
      }),
    ]);
  const alumni = (await alumniFor(user.id)).map((row) => ({
    institution: row.institution,
    degree: row.degree ?? "",
    fieldOfStudy: row.fieldOfStudy ?? "",
    city: row.city ?? "",
    endYear: row.endYear ? String(row.endYear) : "",
    current: row.current,
  }));

  return (
    <div className="flex justify-center gap-6">
      <div className="min-w-0 max-w-3xl flex-1 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">My personal profile</h1>
            <p className="text-sm text-slate-600">
              This is the social side of Godesi — your photo, bio and everything
              you have posted, all on one shareable page. Fill in a handle, a
              headline and your skills and you are listed free in{" "}
              <Link
                href="/professionals"
                className="font-semibold text-indigo-600 underline"
              >
                GoDesi Professionals
              </Link>
              .
            </p>
          </div>
        </div>

        <Card className="border-indigo-200 bg-indigo-50/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5 text-sm text-indigo-950">
              <p className="font-bold">
                👤{" "}
                {user.personalProfileHidden
                  ? "Your personal profile is currently switched off on GoDesi"
                  : "Did you know you can switch your personal profile on or off on GoDesi?"}
              </p>
              <p className="text-xs text-indigo-900">
                {user.personalProfileHidden
                  ? "Only your business card, posts and events are shown publicly. Switch it back on anytime."
                  : "You can hide your personal profile if you want to show only your business on GoDesi — your business card, posts and events stay live."}
              </p>
            </div>
            <form action={togglePersonalProfileVisibilityAction}>
              <input
                type="hidden"
                name="hide"
                value={user.personalProfileHidden ? "0" : "1"}
              />
              <button
                type="submit"
                className="whitespace-nowrap rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                {user.personalProfileHidden
                  ? "Show my personal profile"
                  : "Switch off personal profile"}
              </button>
            </form>
          </div>
        </Card>

        <BecomeEliteGuide eliteSlug={eliteEntry?.slug} username={user.username} compact />

        <ProfileDidYouKnowBonus compact />

        {wantsLifePartner ? (
          <LifePartnerGuide
            singlesEvents={singlesEvents}
            hasRishtaProfile={Boolean(rishtaProfile)}
          />
        ) : null}

        {business ? null : (
          <JoinGoalSteps
            goals={[
              "business-profile",
              ...user.joinGoals.filter((id) => id !== "business-profile"),
            ]}
            intro="Making a business profile? Start with your free business card — a personal profile is optional."
          />
        )}

        <EarnStrip
          user={user}
          balance={balance.balance}
          signupPoints={points.REFERRAL_SIGNUP}
          profilePoints={points.PROFILE_CREATED}
        />

        {user.username ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-50 to-fuchsia-50">
            <span className="text-sm text-slate-700">
              Live at{" "}
              <Link
                href={`/${user.username}`}
                className="font-semibold text-indigo-700 underline"
              >
                godesi.com/{user.username}
              </Link>
            </span>
            <Link
              href={`/${user.username}`}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View my profile
            </Link>
          </Card>
        ) : null}

        <Card>
          <PersonalProfileForm
            key={String(user.personalProfileHidden)}
            profile={{
              name: user.name,
              username: user.username ?? "",
              bio: user.bio,
              location: user.location,
              avatarUrl: user.avatarUrl,
              headline: user.headline,
              lookingFor: user.lookingFor,
              education: user.education,
              experience: user.experience,
              skills: user.skills,
              languages: user.languages,
              videoUrls: user.videoUrls,
              playlistUrl: user.playlistUrl,
              googlePhotosUrl: extractGooglePhotosUrl(user.profileFacts),
              birthMonth: extractBirthMonth(user.profileFacts),
              bornIn: extractBornIn(user.profileFacts),
              rssFeedUrl: extractRssFeedUrl(user.profileFacts),
              openToWork: user.openToWork,
              personalProfileHidden: user.personalProfileHidden,
              whatsappNumber: user.whatsappNumber,
              alumni,
              socials: Object.fromEntries(
                PERSONAL_SOCIALS.map((social) => [
                  social.key,
                  user[social.key],
                ]),
              ),
            }}
            suggestedUsername={suggested}
            playlistVideoLimit={playlistVideoLimit(user)}
          />
        </Card>
      </div>
    </div>
  );
}
