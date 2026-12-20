export const BALCONY_TABLES = "ABCDEFGHIJ".split("");
export const SEATS_PER_BALCONY_TABLE = 10;
export const ASSIGNED_BALCONY_EARLY_PRICE = 75;
export const ASSIGNED_BALCONY_PRICE = 85;
/** New York time: $75 through Dec 20, then $85 starting Dec 21 00:00 EST. */
export const ASSIGNED_BALCONY_PRICE_STEP_AT = new Date("2026-12-21T00:00:00-05:00");

export function assignedBalconyPrice(now = new Date()) {
  return now < ASSIGNED_BALCONY_PRICE_STEP_AT ? ASSIGNED_BALCONY_EARLY_PRICE : ASSIGNED_BALCONY_PRICE;
}

const ASSIGNED_SEAT_PATTERN = /^Balcony Table ([A-J]) · Seat (10|[1-9])$/;

export function assignedBalconySeatName(table: string, seat: number) {
  return `Balcony Table ${table} · Seat ${seat}`;
}

export function parseAssignedBalconySeat(name: string) {
  const match = name.match(ASSIGNED_SEAT_PATTERN);
  return match ? { table: match[1], seat: Number(match[2]) } : null;
}

export const ASSIGNED_BALCONY_TIERS = BALCONY_TABLES.flatMap((table) =>
  Array.from({ length: SEATS_PER_BALCONY_TABLE }, (_, index) => ({
    name: assignedBalconySeatName(table, index + 1),
    note:
      "Assigned upstairs balcony seat · open bar till midnight, 35 food items plus live stations, DJ and dance floor access · includes 1-year GoDesi Pass",
    price: ASSIGNED_BALCONY_PRICE,
    seats: 1,
  })),
);
