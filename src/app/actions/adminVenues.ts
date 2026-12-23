"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { findUsState, normalizeCitySlug } from "@/lib/venueMarketplace";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Admin access required");
  }
  return user;
}

function parseIntOrNull(val: FormDataEntryValue | null): number | null {
  if (!val) return null;
  const n = Number(String(val).trim());
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

async function uniqueSlug(baseText: string): Promise<string> {
  const base = slugify(baseText).slice(0, 80) || "venue";
  let slug = base;
  for (let i = 2; ; i++) {
    const exists = await db.venue.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!exists) return slug;
    slug = `${base}-${i}`;
  }
}

export async function adminCreateVenueAction(formData: FormData) {
  const admin = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const stateRaw = String(formData.get("state") ?? "").trim();
  if (!name || !city) return;

  const stateInfo = findUsState(stateRaw);
  const stateCode = stateInfo?.code ?? (stateRaw || null);
  const stateSlug = stateInfo?.slug ?? (stateRaw ? slugify(stateRaw) : null);
  const citySlug = normalizeCitySlug(city);

  const categories = formData
    .getAll("categories")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const eventTypes = formData
    .getAll("eventTypes")
    .map((v) => String(v).trim())
    .filter(Boolean);

  const slug = await uniqueSlug(name);

  const created = await db.venue.create({
    data: {
      name,
      slug,
      legalName: String(formData.get("legalName") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
      address: String(formData.get("address") ?? "").trim() || null,
      city,
      citySlug,
      state: stateCode,
      stateSlug,
      zipCode: String(formData.get("zipCode") ?? "").trim() || null,
      country: "USA",
      bookingPhone: String(formData.get("bookingPhone") ?? "").trim() || null,
      bookingEmail: String(formData.get("bookingEmail") ?? "").trim() || null,
      website: String(formData.get("website") ?? "").trim() || null,
      contactPerson: String(formData.get("contactPerson") ?? "").trim() || null,
      coverPhotoUrl: String(formData.get("coverPhotoUrl") ?? "").trim() || null,
      indoorOutdoor: String(formData.get("indoorOutdoor") ?? "").trim() || null,
      maxCapacity: parseIntOrNull(formData.get("maxCapacity")),
      seatedCapacity: parseIntOrNull(formData.get("seatedCapacity")),
      totalSqFt: parseIntOrNull(formData.get("totalSqFt")),
      categories,
      eventTypes,
      verified: formData.get("verified") === "on",
      featured: formData.get("featured") === "on",
      status: String(formData.get("status") ?? "ACTIVE") || "ACTIVE",
    },
  });

  await db.venueAuditLog.create({
    data: {
      venueId: created.id,
      actorId: admin.id,
      action: "ADMIN_CREATED_VENUE",
      details: { name: created.name, city: created.city, state: created.state },
    },
  });

  revalidatePath("/admin/venues");
  revalidatePath("/venues");
}

export async function adminUpdateVenueStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const venueId = String(formData.get("venueId") ?? "").trim();
  const field = String(formData.get("field") ?? "").trim();
  const value = String(formData.get("value") ?? "").trim();
  if (!venueId || !field) return;

  if (field === "verified") {
    const next = value === "true";
    await db.venue.update({ where: { id: venueId }, data: { verified: next } });
  } else if (field === "featured") {
    const next = value === "true";
    await db.venue.update({ where: { id: venueId }, data: { featured: next } });
  } else if (field === "status") {
    if (!["ACTIVE", "PENDING", "INACTIVE", "REJECTED"].includes(value)) return;
    await db.venue.update({ where: { id: venueId }, data: { status: value } });
  } else {
    return;
  }

  await db.venueAuditLog.create({
    data: {
      venueId,
      actorId: admin.id,
      action: `ADMIN_SET_${field.toUpperCase()}`,
      details: { field, value },
    },
  });

  revalidatePath("/admin/venues");
  revalidatePath("/venues");
}

export async function adminAddVenueHallAction(formData: FormData) {
  const admin = await requireAdmin();
  const venueId = String(formData.get("venueId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!venueId || !name) return;

  const hallSlugVal = slugify(name).slice(0, 80) || "hall";

  const descriptionVal = String(formData.get("description") ?? "").trim();
  const minCapacityVal = parseIntOrNull(formData.get("minCapacity"));
  const maxCapacityVal = parseIntOrNull(formData.get("maxCapacity"));
  const seatedCapacityVal = parseIntOrNull(formData.get("seatedCapacity"));
  const standingCapacityVal = parseIntOrNull(formData.get("standingCapacity"));
  const sqFtVal = parseIntOrNull(formData.get("sqFt"));
  const foodArrangementsVal = String(formData.get("foodArrangements") ?? "").trim();
  const pricingNotesVal = String(formData.get("pricingNotes") ?? "").trim();

  const hall = await db.venueHall.upsert({
    where: { venueId_slug: { venueId, slug: hallSlugVal } },
    create: {
      venueId,
      name,
      slug: hallSlugVal,
      description: descriptionVal || null,
      minCapacity: minCapacityVal,
      maxCapacity: maxCapacityVal,
      seatedCapacity: seatedCapacityVal,
      standingCapacity: standingCapacityVal,
      sqFt: sqFtVal,
      foodArrangements: foodArrangementsVal || null,
      pricingNotes: pricingNotesVal || null,
    },
    update: {
      name,
      ...(formData.has("description") ? { description: descriptionVal || null } : {}),
      ...(minCapacityVal !== null ? { minCapacity: minCapacityVal } : {}),
      ...(maxCapacityVal !== null ? { maxCapacity: maxCapacityVal } : {}),
      ...(seatedCapacityVal !== null ? { seatedCapacity: seatedCapacityVal } : {}),
      ...(standingCapacityVal !== null ? { standingCapacity: standingCapacityVal } : {}),
      ...(sqFtVal !== null ? { sqFt: sqFtVal } : {}),
      ...(formData.has("foodArrangements")
        ? { foodArrangements: foodArrangementsVal || null }
        : {}),
      ...(formData.has("pricingNotes") ? { pricingNotes: pricingNotesVal || null } : {}),
      active: true,
    },
  });

  // Keep legacy Venue.halls string array in sync
  const venue = await db.venue.findUnique({
    where: { id: venueId },
    select: { halls: true },
  });
  if (venue && !venue.halls.some((h) => h.toLowerCase() === name.toLowerCase())) {
    await db.venue.update({
      where: { id: venueId },
      data: { halls: [...venue.halls, name] },
    });
  }

  await db.venueAuditLog.create({
    data: {
      venueId,
      actorId: admin.id,
      action: "ADMIN_UPSERT_HALL",
      details: { hallId: hall.id, name: hall.name },
    },
  });

  revalidatePath("/admin/venues");
  revalidatePath("/venues");
}

export async function adminDeleteVenueHallAction(formData: FormData) {
  const admin = await requireAdmin();
  const hallId = String(formData.get("hallId") ?? "").trim();
  const venueId = String(formData.get("venueId") ?? "").trim();
  if (!hallId) return;

  const existingHall = await db.venueHall.findUnique({
    where: { id: hallId },
    select: { id: true, name: true, venueId: true },
  });
  if (!existingHall) return;

  await db.venueHall.delete({ where: { id: hallId } });

  const targetVenueId = venueId || existingHall.venueId;
  if (targetVenueId) {
    const venue = await db.venue.findUnique({
      where: { id: targetVenueId },
      select: { halls: true },
    });
    if (venue && venue.halls.length > 0) {
      const nextHalls = venue.halls.filter(
        (h) => h.toLowerCase() !== existingHall.name.toLowerCase(),
      );
      if (nextHalls.length !== venue.halls.length) {
        await db.venue.update({
          where: { id: targetVenueId },
          data: { halls: nextHalls },
        });
      }
    }

    await db.venueAuditLog.create({
      data: {
        venueId: targetVenueId,
        actorId: admin.id,
        action: "ADMIN_DELETED_HALL",
        details: { hallId, name: existingHall.name },
      },
    });
  }

  revalidatePath("/admin/venues");
  revalidatePath("/venues");
}
