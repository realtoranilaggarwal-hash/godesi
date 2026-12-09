import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  KIND_LABELS,
  LISTING_CHECK_DAYS,
  LISTING_REPLY_DAYS,
  priceLabel,
} from "@/lib/listings";
import { formatEventDate } from "@/lib/events";
import { Badge, Card, EmptyState, LinkButton } from "@/components/ui";
import {
  confirmListingAction,
  deleteListingAction,
} from "@/app/actions/listings";
import { PostAnything } from "@/components/PostAnything";
import { DashboardTabs } from "@/components/DashboardTabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My events & listings" };

export default async function MyListingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/listings");

  const [listings, card, events] = await Promise.all([
    db.listing.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
    }),
    db.business.findUnique({
      where: { ownerId: user.id },
      select: {
        slug: true,
        name: true,
        category: true,
        profileType: true,
        logoUrl: true,
      },
    }),
    db.event.findMany({
      where: { organizerId: user.id },
      orderBy: { startsAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        startsAt: true,
        timeZone: true,
        status: true,
        sourceId: true,
      },
    }),
  ]);

  const now = Date.now();
  const checkDue = (listing: (typeof listings)[number]) =>
    listing.kind === "MARKETPLACE" &&
    (listing.availabilityAskedAt !== null ||
      now - listing.confirmedAt.getTime() > LISTING_CHECK_DAYS * 86_400_000);
  const hiddenUnanswered = (listing: (typeof listings)[number]) =>
    listing.availabilityAskedAt !== null &&
    now - listing.availabilityAskedAt.getTime() >
      LISTING_REPLY_DAYS * 86_400_000;

  return (
    <div className="space-y-4">
      <DashboardTabs />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My events &amp; listings</h1>
          <p className="text-sm text-slate-600">
            Your profiles and everything you have posted.
          </p>
        </div>
        <LinkButton href="/listings/new">Post a listing</LinkButton>
      </div>
      <Card className="space-y-2">
        <h2 className="text-lg font-bold">My profiles</h2>
        {card ? (
          <ProfileRow
            icon={card.profileType === "PROFESSIONAL" ? "🎓" : "🏪"}
            title={card.name}
            sub={`${card.profileType === "PROFESSIONAL" ? "Professional profile" : "Business card"} · ${card.category}`}
            view={`/business/${card.slug}`}
            edit="/dashboard/profile"
          />
        ) : (
          <ProfileRow
            icon="🏪"
            title="Business card or professional profile"
            sub="Not made yet — free, takes 2 minutes"
            edit="/post?type=business"
            editLabel="Create"
          />
        )}
        <ProfileRow
          icon="🙋"
          title="Personal profile"
          sub={user.username ? `godesi.com/${user.username}` : "Pick your name"}
          view={user.username ? `/${user.username}` : undefined}
          edit="/dashboard/me"
        />
      </Card>

      {events.length ? (
        <Card className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">My events</h2>
            <Link
              href="/dashboard/tickets"
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              Bookings &amp; ticket types →
            </Link>
          </div>
          {events.map((event) => (
            <div
              key={event.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3"
            >
              <span aria-hidden className="text-2xl">
                🎟️
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/events/${event.slug}`}
                  className="font-semibold hover:text-indigo-600"
                >
                  {event.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {formatEventDate(event.startsAt, event.timeZone)}
                </p>
              </div>
              <Badge
                tone={
                  event.status === "APPROVED"
                    ? "green"
                    : event.status === "PENDING"
                      ? "amber"
                      : "red"
                }
              >
                {event.status === "APPROVED"
                  ? "Live"
                  : event.status === "PENDING"
                    ? "Waiting for review"
                    : "Not approved"}
              </Badge>
              {event.sourceId ? null : (
                <Link
                  href={`/events/${event.slug}/edit`}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Edit
                </Link>
              )}
            </div>
          ))}
        </Card>
      ) : null}

      <PostAnything
        title="What would you like to list?"
        hasCard={Boolean(card)}
        inDashboard
      />

      {listings.length ? (
        <Card className="space-y-2">
          {listings.map((listing) => (
            <div
              key={listing.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3"
            >
              {listing.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={listing.images[0].url}
                  alt=""
                  className="h-14 w-20 rounded-lg object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <Link
                  href={`/listings/${listing.slug}`}
                  className="font-semibold hover:text-indigo-600"
                >
                  {listing.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {KIND_LABELS[listing.kind]} · {listing.city} · {priceLabel(listing)}
                </p>
              </div>
              <Badge tone={listing.status === "APPROVED" ? "green" : "amber"}>
                {listing.status.toLowerCase()}
              </Badge>
              {checkDue(listing) ? (
                <form
                  action={confirmListingAction}
                  className="flex items-center gap-2"
                >
                  <input type="hidden" name="id" value={listing.id} />
                  <span className="text-xs text-amber-700">
                    {hiddenUnanswered(listing)
                      ? "Hidden from Buy & sell —"
                      : "Still for sale?"}
                  </span>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Yes, still available
                  </button>
                </form>
              ) : null}
              <Link
                href={`/listings/${listing.slug}/edit`}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Edit
              </Link>
              <form action={deleteListingAction}>
                <input type="hidden" name="id" value={listing.id} />
                <button
                  type="submit"
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  {checkDue(listing) ? "Sold — remove" : "Delete"}
                </button>
              </form>
            </div>
          ))}
        </Card>
      ) : (
        <EmptyState
          title="No listings yet"
          body="Post a flat, a room to share or something to sell — it is free and reaches the whole community."
        />
      )}
    </div>
  );
}

function ProfileRow({
  icon,
  title,
  sub,
  view,
  edit,
  editLabel = "Edit",
}: {
  icon: string;
  title: string;
  sub: string;
  view?: string;
  edit: string;
  editLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
      <span aria-hidden className="text-2xl">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-slate-500">{sub}</p>
      </div>
      {view ? (
        <Link
          href={view}
          className="text-xs font-semibold text-indigo-600 hover:underline"
        >
          View
        </Link>
      ) : null}
      <Link
        href={edit}
        className="text-xs font-semibold text-indigo-600 hover:underline"
      >
        {editLabel}
      </Link>
    </div>
  );
}
