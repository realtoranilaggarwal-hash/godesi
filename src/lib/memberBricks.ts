import { db } from "@/lib/db";
import { requestCurrency } from "@/lib/currency";

const BOARD = 1000;
const BRICK = 10; // member bricks are the standard 10x10 (100px) $10 tile

/** $0 free order — currency is cosmetic; requestCurrency throws off-request. */
function orderCurrency() {
  try {
    return requestCurrency();
  } catch {
    return "INR" as const;
  }
}

const COLS = BOARD / BRICK;
/** GoDesi Village: the bottom 10 rows, where every member's free brick lives. */
export const VILLAGE_Y = 900;
/** Marks bricks placed automatically at signup (the member hasn't picked yet). */
export const FOUNDING_BRICK_NOTE =
  "Founding member of GoDesi — this brick stays on the wall for life.";
/** Set once the member picks their own spot in the village. */
export const FOUNDING_BRICK_PICKED_NOTE =
  "Founding member of GoDesi — picked this spot in GoDesi Village.";

type Box = { x: number; y: number; w: number; h: number };

export const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * Members who haven't picked a spot get the next open cell from the bottom row
 * up, left to right, so the village fills from the ground and the rest of the
 * wall stays open for paid banners. The first pass only uses checkerboard
 * cells, so every early brick has an empty square on each side to grow into;
 * once those run out, later members fill the gaps.
 */
export function pickMemberBrickCell(blocks: Box[]) {
  const taken = new Set<number>();
  for (const b of blocks) {
    const y1 = Math.floor(b.y / BRICK);
    const y2 = Math.floor((b.y + b.h - 1) / BRICK);
    const x1 = Math.floor(b.x / BRICK);
    const x2 = Math.floor((b.x + b.w - 1) / BRICK);
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) taken.add(y * COLS + x);
  }
  const open = (x: number, y: number) =>
    !taken.has(y * COLS + x) &&
    (x === 0 || !taken.has(y * COLS + x - 1)) &&
    (x === COLS - 1 || !taken.has(y * COLS + x + 1)) &&
    (y === COLS - 1 || !taken.has((y + 1) * COLS + x)) &&
    (y === 0 || !taken.has((y - 1) * COLS + x));
  const villageTop = VILLAGE_Y / BRICK;
  for (const spaced of [true, false])
    for (let y = COLS - 1; y >= (spaced ? villageTop : 0); y--)
      for (let x = 0; x < COLS; x++)
        if (spaced ? (x + y) % 2 === 1 && open(x, y) : !taken.has(y * COLS + x))
          return { x: x * BRICK, y: y * BRICK };
  return null;
}

/** The member's free founding brick and whether they picked its spot yet. */
export async function founderBrick(userId: string) {
  const brick = await db.wallBlock.findFirst({
    where: {
      advertiserId: userId,
      w: BRICK,
      h: BRICK,
      description: { in: [FOUNDING_BRICK_NOTE, FOUNDING_BRICK_PICKED_NOTE] },
      orders: { some: { provider: "free" } },
    },
    select: { x: true, y: true, description: true },
  });
  return brick
    ? {
        x: brick.x,
        y: brick.y,
        picked: brick.description === FOUNDING_BRICK_PICKED_NOTE,
      }
    : null;
}

async function nextMemberBrickCell() {
  const blocks = await db.wallBlock.findMany({
    where: { status: { in: ["ACTIVE", "PENDING", "DRAFT"] } },
    select: { x: true, y: true, w: true, h: true },
  });
  return pickMemberBrickCell(blocks);
}

/** Where a founding brick opens: the member's page, else their card, else the join page. */
function memberBrickHref(user: {
  username: string | null;
  business: { slug: string } | null;
}) {
  return user.username
    ? `/${user.username}`
    : user.business
      ? `/business/${user.business.slug}`
      : "/start";
}

/**
 * Re-points the member's founding brick after they get a username or a card.
 * Bricks are handed out at signup, often before either exists, and would
 * otherwise keep linking to /start for good.
 */
export async function syncFounderBrickLink(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { username: true, business: { select: { slug: true } } },
  });
  if (!user) return;
  await db.wallBlock.updateMany({
    where: {
      advertiserId: userId,
      description: { in: [FOUNDING_BRICK_NOTE, FOUNDING_BRICK_PICKED_NOTE] },
      y: { gte: VILLAGE_Y },
      w: BRICK,
      h: BRICK,
      orders: { none: { provider: { not: "free" } } },
    },
    data: { linkUrl: memberBrickHref(user) },
  });
}

/**
 * One free founding brick per member, auto-placed. Hover shows their name and
 * picture; clicking opens their profile (or card, or the join page). Safe to
 * call more than once — the unique free-order index makes repeats a no-op.
 */
export async function assignMemberBrick(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      avatarUrl: true,
      business: { select: { slug: true, logoUrl: true } },
    },
  });
  if (!user) return null;
  const spot = await nextMemberBrickCell();
  if (!spot) return null;
  try {
    const block = await db.wallBlock.create({
      data: {
        ...spot,
        w: BRICK,
        h: BRICK,
        title: user.name,
        imageUrl: user.business?.logoUrl ?? user.avatarUrl ?? "",
        linkUrl: memberBrickHref(user),
        description: FOUNDING_BRICK_NOTE,
        // Auto-approved: the only content is the member's own name and photo.
        status: "ACTIVE",
        advertiserId: user.id,
      },
    });
    await db.adOrder.create({
      data: {
        userId: user.id,
        wallBlockId: block.id,
        slot: "WALL",
        pricing: "MONTHLY",
        months: 1,
        amountMinor: 0,
        currency: orderCurrency(),
        provider: "free",
        status: "PAID",
      },
    });
    return block;
  } catch {
    // wall_one_free_order_per_user — they already have their brick.
    return null;
  }
}
