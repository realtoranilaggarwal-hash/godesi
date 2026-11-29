/**
 * Moves every automatic founding brick to a random, spaced-out spot (see
 * pickMemberBrickCell), so the wall shows members everywhere instead of one
 * strip. Dry run by default; pass --apply to save. --json=path writes the layout.
 */
import { writeFileSync } from "node:fs";
import { db } from "@/lib/db";
import { FOUNDING_BRICK_NOTE, pickMemberBrickCell } from "@/lib/memberBricks";

const apply = process.argv.includes("--apply");
const out = process.argv.find((arg) => arg.startsWith("--json="))?.slice(7);

async function main() {
  // One transaction: the table lock keeps new wall bookings out while bricks
  // move, and a failure part way rolls every move back.
  await db.$transaction(
    async (tx) => {
      if (apply) {
        await tx.$executeRawUnsafe(
          'LOCK TABLE "WallBlock" IN SHARE ROW EXCLUSIVE MODE',
        );
      }
      const blocks = await tx.wallBlock.findMany({
        where: { status: { in: ["ACTIVE", "PENDING", "DRAFT"] } },
        select: { id: true, x: true, y: true, w: true, h: true, description: true },
      });
      const freeIds = new Set(
        (
          await tx.adOrder.findMany({
            where: { provider: "free", wallBlockId: { not: null } },
            select: { wallBlockId: true },
          })
        ).map((order) => order.wallBlockId as string),
      );
      // Only bricks placed at signup; spots members picked themselves stay.
      const moving = blocks.filter(
        (block) =>
          freeIds.has(block.id) &&
          block.description === FOUNDING_BRICK_NOTE &&
          block.w === 10 &&
          block.h === 10 &&
          block.y < 900,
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
          await tx.wallBlock.update({
            where: { id: move.id },
            data: { x: move.x, y: move.y },
          });
        }
      }
    },
    { timeout: 120_000 },
  );
}

main().finally(() => db.$disconnect());
