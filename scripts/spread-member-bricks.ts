/**
 * Moves every free founding brick to a random, spaced-out spot (see
 * pickMemberBrickCell), so the wall shows members everywhere instead of one
 * strip. Dry run by default; pass --apply to save. --json=path writes the layout.
 */
import { writeFileSync } from "node:fs";
import { db } from "@/lib/db";
import { pickMemberBrickCell } from "@/lib/memberBricks";

const apply = process.argv.includes("--apply");
const out = process.argv.find((arg) => arg.startsWith("--json="))?.slice(7);

async function main() {
  const blocks = await db.wallBlock.findMany({
    where: { status: { in: ["ACTIVE", "PENDING", "DRAFT"] } },
    select: { id: true, x: true, y: true, w: true, h: true },
  });
  const freeIds = new Set(
    (
      await db.adOrder.findMany({
        where: { provider: "free", wallBlockId: { not: null } },
        select: { wallBlockId: true },
      })
    ).map((order) => order.wallBlockId as string),
  );
  // Leave free-zone picks alone: members chose those spots themselves.
  const moving = blocks.filter(
    (block) =>
      freeIds.has(block.id) && block.w === 10 && block.h === 10 && block.y < 900,
  );
  const placed = blocks.filter((block) => !moving.includes(block));
  const moves: { id: string; x: number; y: number }[] = [];
  for (const block of moving) {
    const spot = pickMemberBrickCell(placed);
    if (!spot) break;
    placed.push({ ...block, ...spot });
    moves.push({ id: block.id, ...spot });
  }
  console.log(`bricks=${moving.length} moved=${moves.length} apply=${apply}`);
  if (out) {
    writeFileSync(out, JSON.stringify({ placed, moved: moves.map((m) => m.id) }));
  }
  if (apply) {
    for (const move of moves) {
      await db.wallBlock.update({
        where: { id: move.id },
        data: { x: move.x, y: move.y },
      });
    }
  }
}

main().finally(() => db.$disconnect());
