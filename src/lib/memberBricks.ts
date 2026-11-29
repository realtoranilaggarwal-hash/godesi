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
/** Marks bricks placed automatically at signup (not spots members chose). */
export const FOUNDING_BRICK_NOTE =
  "Founding member of GoDesi — this brick stays on the wall for life.";
/** The bottom 10 rows are the free zone members pick from themselves. */
const AUTO_ROWS = 90;

type Box = { x: number; y: number; w: number; h: number };

function takenCells(blocks: Box[]) {
  const taken = new Set<number>();
  for (const b of blocks) {
    const y1 = Math.floor(b.y / BRICK);
    const y2 = Math.floor((b.y + b.h - 1) / BRICK);
    const x1 = Math.floor(b.x / BRICK);
    const x2 = Math.floor((b.x + b.w - 1) / BRICK);
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) taken.add(y * COLS + x);
  }
  return taken;
}

/**
 * Founding bricks land on a random spot above the free zone, on every other
 * row and column and never touching another brick or banner, so members are
 * spread across the whole wall with gaps instead of packed in one strip.
 */
export function pickMemberBrickCell(blocks: Box[], random = Math.random) {
  const taken = takenCells(blocks);
  const open = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < COLS && y < COLS && !taken.has(y * COLS + x);
  const spaced: number[] = [];
  const free: number[] = [];
  for (let y = 0; y < AUTO_ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (!open(x, y)) continue;
      free.push(y * COLS + x);
      if (x % 2 || y % 2) continue;
      let clear = true;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const onBoard = nx >= 0 && ny >= 0 && nx < COLS && ny < COLS;
          if (onBoard && !open(nx, ny)) clear = false;
        }
      if (clear) spaced.push(y * COLS + x);
    }
  const pool = spaced.length ? spaced : free;
  if (!pool.length) {
    for (let y = AUTO_ROWS; y < COLS; y++)
      for (let x = 0; x < COLS; x++) if (open(x, y)) pool.push(y * COLS + x);
  }
  if (!pool.length) return null;
  const cell = pool[Math.floor(random() * pool.length)];
  return { x: (cell % COLS) * BRICK, y: Math.floor(cell / COLS) * BRICK };
}

async function nextMemberBrickCell() {
  const blocks = await db.wallBlock.findMany({
    where: { status: { in: ["ACTIVE", "PENDING", "DRAFT"] } },
    select: { x: true, y: true, w: true, h: true },
  });
  return pickMemberBrickCell(blocks);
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
        linkUrl: user.username
          ? `/${user.username}`
          : user.business
            ? `/business/${user.business.slug}`
            : "/start",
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
