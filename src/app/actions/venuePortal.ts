"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { type ActionState, fieldError } from "@/lib/actions";
import { canEditVenue, uniqueVenueSlug } from "@/lib/venues";
import {
  findUsState,
  normalizeCitySlug,
  venueSeoPath,
} from "@/lib/venueMarketplace";
import { slugify } from "@/lib/slug";

function parseIntOrNull(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function parseHttpsUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function parseUrlLines(raw: FormDataEntryValue | null, max = 30): string[] {
  const text = String(raw ?? "");
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const valid = parseHttpsUrl(trimmed);
    if (!valid) {
      throw new Error(`Invalid URL: "${trimmed}" — links must start with https://`);
    }
    if (!out.includes(valid)) out.push(valid);
    if (out.length >= max) break;
  }
  return out;
}

function parseStringList(formData: FormData, key: string): string[] {
  const entries = formData
    .getAll(key)
    .map((v) => String(v).trim())
    .filter(Boolean);
  return Array.from(new Set(entries));
}

async function syncLegacyHalls(venueId: string) {
  const activeHalls = await db.venueHall.findMany({
    where: { venueId, active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { name: true },
  });
  await db.venue.update({
    where: { id: venueId },
    data: { halls: activeHalls.map((h) => h.name) },
  });
}

type OnboardingHallInput = {
  name: string;
  description?: string;
  minCapacity?: string | number | null;
  maxCapacity?: string | number | null;
  sqFt?: string | number | null;
  foodArrangements?: string;
  pricingNotes?: string;
};

/**
 * Multi-step self-onboarding action for /venues/join.
 * Supports saving a DRAFT or submitting as PENDING for admin review.
 */
export async function saveVenueOnboardingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let redirectTarget: string | null = null;
  try {
    const user = await requireUser();
    const intent = String(formData.get("intent") ?? "submit").trim();
    const isDraft = intent === "draft";
    const draftVenueId = String(formData.get("draftVenueId") ?? "").trim();

    const name = String(formData.get("name") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    if (!name || name.length < 2) {
      return { error: "Enter your venue name (at least 2 characters)." };
    }
    if (!city || city.length < 2) {
      return { error: "Enter your venue city." };
    }

    const stateRaw = String(formData.get("state") ?? "").trim();
    const stateInfo = findUsState(stateRaw);
    if (!isDraft && !stateRaw) {
      return { error: "Select your state before submitting." };
    }

    const stateCode = stateInfo?.code ?? (stateRaw || null);
    const stateSlug =
      stateInfo?.slug ?? (stateRaw ? slugify(stateRaw) || null : null);
    const citySlug = normalizeCitySlug(city);

    const websiteRaw = String(formData.get("website") ?? "").trim();
    const website = websiteRaw ? parseHttpsUrl(websiteRaw) : null;
    if (websiteRaw && !website) {
      return { error: "Website URL must start with https://" };
    }

    const coverRaw = String(formData.get("coverPhotoUrl") ?? "").trim();
    const coverPhotoUrl = coverRaw ? parseHttpsUrl(coverRaw) : null;
    if (coverRaw && !coverPhotoUrl) {
      return { error: "Cover photo URL must start with https://" };
    }

    const virtualTourRaw = String(formData.get("virtualTourUrl") ?? "").trim();
    const virtualTourUrl = virtualTourRaw ? parseHttpsUrl(virtualTourRaw) : null;
    if (virtualTourRaw && !virtualTourUrl) {
      return { error: "Virtual tour URL must start with https://" };
    }

    const galleryUrls = parseUrlLines(formData.get("galleryUrls"), 30);
    const videoUrls = parseUrlLines(formData.get("videoUrls"), 10);
    const floorPlanUrls = parseUrlLines(formData.get("floorPlanUrls"), 10);
    const brochureUrls = parseUrlLines(formData.get("brochureUrls"), 10);

    const mediaAuthorized = formData.get("mediaAuthorized") === "on";
    const hasAnyMedia = Boolean(
      coverPhotoUrl ||
        galleryUrls.length ||
        videoUrls.length ||
        virtualTourUrl ||
        floorPlanUrls.length ||
        brochureUrls.length,
    );
    if (!isDraft && hasAnyMedia && !mediaAuthorized) {
      return {
        error:
          "Please confirm you own or are authorized to publish the photos, videos, and media links provided.",
      };
    }

    let parsedHalls: OnboardingHallInput[] = [];
    const hallsJson = String(formData.get("hallsJson") ?? "").trim();
    if (hallsJson) {
      try {
        const arr = JSON.parse(hallsJson);
        if (Array.isArray(arr)) {
          parsedHalls = arr
            .filter((h) => h && typeof h.name === "string" && h.name.trim())
            .slice(0, 30);
        }
      } catch {
        return { error: "Invalid hall data. Please check your halls list." };
      }
    }

    const categories = parseStringList(formData, "categories");
    const eventTypes = parseStringList(formData, "eventTypes");
    const facilities = parseStringList(formData, "facilities");
    const cateringOptions = parseStringList(formData, "cateringOptions");

    const nextStatus = isDraft
      ? "DRAFT"
      : user.role === "ADMIN"
        ? "ACTIVE"
        : "PENDING";

    const venueData = {
      name,
      legalName: String(formData.get("legalName") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
      city,
      citySlug,
      state: stateCode,
      stateSlug,
      zipCode: String(formData.get("zipCode") ?? "").trim() || null,
      country: stateInfo ? "USA" : String(formData.get("country") ?? "USA").trim() || "USA",
      address: String(formData.get("address") ?? "").trim() || null,
      contactPerson: String(formData.get("contactPerson") ?? "").trim() || null,
      bookingEmail: String(formData.get("bookingEmail") ?? "").trim() || null,
      bookingPhone: String(formData.get("bookingPhone") ?? "").trim() || null,
      website,
      businessHours: String(formData.get("businessHours") ?? "").trim() || null,
      yearsInOperation: parseIntOrNull(formData.get("yearsInOperation")),
      indoorOutdoor: String(formData.get("indoorOutdoor") ?? "").trim() || null,
      totalSqFt: parseIntOrNull(formData.get("totalSqFt")),
      maxCapacity: parseIntOrNull(formData.get("maxCapacity")),
      seatedCapacity: parseIntOrNull(formData.get("seatedCapacity")),
      theaterCapacity: parseIntOrNull(formData.get("theaterCapacity")),
      standingCapacity: parseIntOrNull(formData.get("standingCapacity")),
      categories,
      eventTypes,
      facilities,
      cateringOptions,
      coverPhotoUrl,
      videoUrls,
      virtualTourUrl,
      floorPlanUrls,
      brochureUrls,
      mediaAuthorized,
      bookable: formData.get("bookable") !== "off",
      status: nextStatus,
    };

    let venueId: string;
    let venueSlug: string | null = null;

    if (draftVenueId) {
      const existing = await db.venue.findUnique({
        where: { id: draftVenueId },
        select: { id: true, slug: true, ownerId: true },
      });
      if (!existing || !canEditVenue(user, existing)) {
        return { error: "You do not have permission to edit this draft." };
      }
      const updated = await db.venue.update({
        where: { id: existing.id },
        data: venueData,
        select: { id: true, slug: true },
      });
      venueId = updated.id;
      venueSlug = updated.slug;
    } else {
      const existingSame = await db.venue.findFirst({
        where: {
          name: { equals: name, mode: "insensitive" },
          city: { equals: city, mode: "insensitive" },
        },
        select: { id: true, slug: true, ownerId: true },
      });
      if (existingSame) {
        if (existingSame.ownerId === user.id) {
          const updated = await db.venue.update({
            where: { id: existingSame.id },
            data: venueData,
            select: { id: true, slug: true },
          });
          venueId = updated.id;
          venueSlug = updated.slug;
        } else {
          return {
            error:
              "A venue with that name and city is already listed on GoDesi. Visit its page to claim ownership instead of creating a duplicate listing.",
          };
        }
      } else {
        const slug = await uniqueVenueSlug(name, city);
        const created = await db.venue.create({
          data: {
            ...venueData,
            slug,
            ownerId: user.id,
            claimedAt: new Date(),
          },
          select: { id: true, slug: true },
        });
        venueId = created.id;
        venueSlug = created.slug;
      }
    }

    // Save gallery photos if provided
    if (galleryUrls.length > 0) {
      await db.venuePhoto.deleteMany({ where: { venueId } });
      await db.venuePhoto.createMany({
        data: galleryUrls.map((url, idx) => ({
          venueId,
          url,
          sortOrder: idx,
        })),
      });
    }

    // Save halls if provided
    if (parsedHalls.length > 0) {
      for (let i = 0; i < parsedHalls.length; i++) {
        const h = parsedHalls[i];
        const hName = h.name.trim();
        const hSlug = slugify(hName).slice(0, 80) || `hall-${i + 1}`;
        const minCap =
          h.minCapacity !== undefined && h.minCapacity !== null && String(h.minCapacity).trim() !== ""
            ? Math.max(0, Math.round(Number(h.minCapacity))) || null
            : null;
        const maxCap =
          h.maxCapacity !== undefined && h.maxCapacity !== null && String(h.maxCapacity).trim() !== ""
            ? Math.max(0, Math.round(Number(h.maxCapacity))) || null
            : null;
        const sqFt =
          h.sqFt !== undefined && h.sqFt !== null && String(h.sqFt).trim() !== ""
            ? Math.max(0, Math.round(Number(h.sqFt))) || null
            : null;

        await db.venueHall.upsert({
          where: { venueId_slug: { venueId, slug: hSlug } },
          create: {
            venueId,
            name: hName,
            slug: hSlug,
            description: h.description?.trim() || null,
            minCapacity: minCap,
            maxCapacity: maxCap,
            sqFt,
            foodArrangements: h.foodArrangements?.trim() || null,
            pricingNotes: h.pricingNotes?.trim() || null,
            sortOrder: i + 1,
            active: true,
          },
          update: {
            name: hName,
            description: h.description?.trim() || null,
            minCapacity: minCap,
            maxCapacity: maxCap,
            sqFt,
            foodArrangements: h.foodArrangements?.trim() || null,
            pricingNotes: h.pricingNotes?.trim() || null,
            sortOrder: i + 1,
            active: true,
          },
        });
      }
      await syncLegacyHalls(venueId);
    }

    await db.venueAuditLog.create({
      data: {
        venueId,
        actorId: user.id,
        action: isDraft ? "OWNER_SAVED_DRAFT" : "OWNER_SUBMITTED_VENUE",
        details: { status: nextStatus, hallsCount: parsedHalls.length },
      },
    });

    revalidatePath("/venues");
    revalidatePath("/venues/dashboard");
    revalidatePath("/admin/venues");
    if (venueSlug) {
      revalidatePath(
        venueSeoPath({ id: venueId, slug: venueSlug, state: stateCode, stateSlug, city, citySlug }),
      );
    }

    redirectTarget = `/venues/dashboard/${venueId}?${isDraft ? "saved=draft" : "submitted=1"}`;
  } catch (error) {
    return fieldError(error);
  }
  redirect(redirectTarget);
}

/** Owner updates full venue profile & details from /venues/dashboard/[id]. */
export async function ownerUpdateVenueProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const venueId = String(formData.get("venueId") ?? "").trim();
    const venue = await db.venue.findUnique({ where: { id: venueId } });
    if (!venue) return { error: "Venue not found." };
    if (!canEditVenue(user, venue)) {
      return { error: "You do not have permission to edit this venue." };
    }

    const name = String(formData.get("name") ?? "").trim() || venue.name;
    const city = String(formData.get("city") ?? "").trim() || venue.city;
    const stateRaw = String(formData.get("state") ?? "").trim();
    const stateInfo = findUsState(stateRaw);
    const stateCode = stateInfo?.code ?? (stateRaw || null);
    const stateSlug =
      stateInfo?.slug ?? (stateRaw ? slugify(stateRaw) || null : null);
    const citySlug = normalizeCitySlug(city);

    const websiteRaw = String(formData.get("website") ?? "").trim();
    const website = websiteRaw ? parseHttpsUrl(websiteRaw) : null;
    if (websiteRaw && !website) {
      return { error: "Website URL must start with https://" };
    }

    const mapsRaw = String(formData.get("mapsUrl") ?? "").trim();
    const mapsUrl = mapsRaw ? parseHttpsUrl(mapsRaw) : null;
    if (mapsRaw && !mapsUrl) {
      return { error: "Google Maps URL must start with https://" };
    }

    const submitForReview = formData.get("submitForReview") === "1";
    const nextStatus =
      submitForReview && venue.status === "DRAFT"
        ? user.role === "ADMIN"
          ? "ACTIVE"
          : "PENDING"
        : venue.status;

    await db.venue.update({
      where: { id: venue.id },
      data: {
        name,
        legalName: String(formData.get("legalName") ?? "").trim() || null,
        description: String(formData.get("description") ?? "").trim() || null,
        address: String(formData.get("address") ?? "").trim() || null,
        city,
        citySlug,
        state: stateCode,
        stateSlug,
        zipCode: String(formData.get("zipCode") ?? "").trim() || null,
        country: stateInfo ? "USA" : String(formData.get("country") ?? "USA").trim() || "USA",
        contactPerson: String(formData.get("contactPerson") ?? "").trim() || null,
        bookingEmail: String(formData.get("bookingEmail") ?? "").trim() || null,
        bookingPhone: String(formData.get("bookingPhone") ?? "").trim() || null,
        website,
        mapsUrl,
        businessHours: String(formData.get("businessHours") ?? "").trim() || null,
        yearsInOperation: parseIntOrNull(formData.get("yearsInOperation")),
        indoorOutdoor: String(formData.get("indoorOutdoor") ?? "").trim() || null,
        totalSqFt: parseIntOrNull(formData.get("totalSqFt")),
        maxCapacity: parseIntOrNull(formData.get("maxCapacity")),
        seatedCapacity: parseIntOrNull(formData.get("seatedCapacity")),
        theaterCapacity: parseIntOrNull(formData.get("theaterCapacity")),
        standingCapacity: parseIntOrNull(formData.get("standingCapacity")),
        categories: parseStringList(formData, "categories"),
        eventTypes: parseStringList(formData, "eventTypes"),
        facilities: parseStringList(formData, "facilities"),
        cateringOptions: parseStringList(formData, "cateringOptions"),
        bookable: formData.get("bookable") === "on",
        status: nextStatus,
      },
    });

    await db.venueAuditLog.create({
      data: {
        venueId: venue.id,
        actorId: user.id,
        action: submitForReview ? "OWNER_SUBMITTED_FOR_REVIEW" : "OWNER_UPDATED_PROFILE",
        details: { status: nextStatus },
      },
    });

    revalidatePath("/venues");
    revalidatePath("/venues/dashboard");
    revalidatePath(`/venues/dashboard/${venue.id}`);
    revalidatePath(
      venueSeoPath({
        id: venue.id,
        slug: venue.slug,
        state: stateCode,
        stateSlug,
        city,
        citySlug,
      }),
    );

    return {
      success: submitForReview
        ? "Venue submitted for review! Our team will verify and publish it shortly."
        : "Venue profile updated.",
    };
  } catch (error) {
    return fieldError(error);
  }
}

/** Owner creates or edits a VenueHall record (supports clearing measurements). */
export async function ownerSaveVenueHallAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const venueId = String(formData.get("venueId") ?? "").trim();
    const hallId = String(formData.get("hallId") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();

    if (!name || name.length < 2) {
      return { error: "Enter a hall or space name." };
    }

    const venue = await db.venue.findUnique({ where: { id: venueId } });
    if (!venue) return { error: "Venue not found." };
    if (!canEditVenue(user, venue)) {
      return { error: "You do not have permission to edit halls for this venue." };
    }

    const photos = parseUrlLines(formData.get("photos"), 15);
    const facilities = parseStringList(formData, "facilities");
    const data = {
      name,
      description: String(formData.get("description") ?? "").trim() || null,
      photos,
      minCapacity: parseIntOrNull(formData.get("minCapacity")),
      maxCapacity: parseIntOrNull(formData.get("maxCapacity")),
      seatedCapacity: parseIntOrNull(formData.get("seatedCapacity")),
      standingCapacity: parseIntOrNull(formData.get("standingCapacity")),
      sqFt: parseIntOrNull(formData.get("sqFt")),
      facilities,
      foodArrangements:
        String(formData.get("foodArrangements") ?? "").trim() || null,
      pricingNotes: String(formData.get("pricingNotes") ?? "").trim() || null,
      minGuests: parseIntOrNull(formData.get("minGuests")),
      availabilityNotes:
        String(formData.get("availabilityNotes") ?? "").trim() || null,
      sortOrder: parseIntOrNull(formData.get("sortOrder")) ?? 0,
      active: formData.get("active") !== "off",
    };

    if (hallId) {
      const existing = await db.venueHall.findUnique({
        where: { id: hallId },
        select: { id: true, venueId: true },
      });
      if (!existing || existing.venueId !== venue.id) {
        return { error: "Hall not found for this venue." };
      }
      await db.venueHall.update({ where: { id: hallId }, data });
    } else {
      const hSlug = slugify(name).slice(0, 80) || "hall";
      await db.venueHall.upsert({
        where: { venueId_slug: { venueId: venue.id, slug: hSlug } },
        create: { venueId: venue.id, slug: hSlug, ...data },
        update: data,
      });
    }

    await syncLegacyHalls(venue.id);

    await db.venueAuditLog.create({
      data: {
        venueId: venue.id,
        actorId: user.id,
        action: hallId ? "OWNER_UPDATED_HALL" : "OWNER_CREATED_HALL",
        details: { hallId: hallId || null, name },
      },
    });

    revalidatePath(`/venues/dashboard/${venue.id}`);
    revalidatePath(venueSeoPath(venue));
    return { success: hallId ? `Updated "${name}".` : `Added "${name}".` };
  } catch (error) {
    return fieldError(error);
  }
}

/** Owner deletes a VenueHall and syncs legacy Venue.halls. */
export async function ownerDeleteVenueHallAction(formData: FormData) {
  const user = await requireUser();
  const venueId = String(formData.get("venueId") ?? "").trim();
  const hallId = String(formData.get("hallId") ?? "").trim();
  if (!venueId || !hallId) return;

  const venue = await db.venue.findUnique({ where: { id: venueId } });
  if (!venue || !canEditVenue(user, venue)) return;

  const existing = await db.venueHall.findUnique({
    where: { id: hallId },
    select: { id: true, venueId: true, name: true },
  });
  if (!existing || existing.venueId !== venue.id) return;

  await db.venueHall.delete({ where: { id: hallId } });
  await syncLegacyHalls(venue.id);

  await db.venueAuditLog.create({
    data: {
      venueId: venue.id,
      actorId: user.id,
      action: "OWNER_DELETED_HALL",
      details: { hallId, name: existing.name },
    },
  });

  revalidatePath(`/venues/dashboard/${venue.id}`);
  revalidatePath(venueSeoPath(venue));
}

/** Owner updates cover photo, logo, gallery, videos, virtual tour, floor plans & brochures. */
export async function ownerUpdateVenueMediaAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await requireUser();
    const venueId = String(formData.get("venueId") ?? "").trim();
    const venue = await db.venue.findUnique({ where: { id: venueId } });
    if (!venue) return { error: "Venue not found." };
    if (!canEditVenue(user, venue)) {
      return { error: "You do not have permission to edit media for this venue." };
    }

    const coverRaw = String(formData.get("coverPhotoUrl") ?? "").trim();
    const coverPhotoUrl = coverRaw ? parseHttpsUrl(coverRaw) : null;
    if (coverRaw && !coverPhotoUrl) {
      return { error: "Cover photo URL must start with https://" };
    }

    const logoRaw = String(formData.get("logoUrl") ?? "").trim();
    const logoUrl = logoRaw ? parseHttpsUrl(logoRaw) : null;
    if (logoRaw && !logoUrl) {
      return { error: "Logo URL must start with https://" };
    }

    const virtualTourRaw = String(formData.get("virtualTourUrl") ?? "").trim();
    const virtualTourUrl = virtualTourRaw ? parseHttpsUrl(virtualTourRaw) : null;
    if (virtualTourRaw && !virtualTourUrl) {
      return { error: "Virtual tour URL must start with https://" };
    }

    const galleryUrls = parseUrlLines(formData.get("galleryUrls"), 40);
    const videoUrls = parseUrlLines(formData.get("videoUrls"), 15);
    const floorPlanUrls = parseUrlLines(formData.get("floorPlanUrls"), 15);
    const brochureUrls = parseUrlLines(formData.get("brochureUrls"), 15);
    const mediaAuthorized = formData.get("mediaAuthorized") === "on";

    const hasAnyMedia = Boolean(
      coverPhotoUrl ||
        logoUrl ||
        virtualTourUrl ||
        galleryUrls.length ||
        videoUrls.length ||
        floorPlanUrls.length ||
        brochureUrls.length,
    );
    if (hasAnyMedia && !mediaAuthorized) {
      return {
        error:
          "Confirm the media authorization checkbox before saving photos, videos, floor plans, or brochures.",
      };
    }

    await db.$transaction([
      db.venue.update({
        where: { id: venue.id },
        data: {
          coverPhotoUrl,
          logoUrl,
          virtualTourUrl,
          videoUrls,
          floorPlanUrls,
          brochureUrls,
          mediaAuthorized,
        },
      }),
      db.venuePhoto.deleteMany({ where: { venueId: venue.id } }),
      ...(galleryUrls.length > 0
        ? [
            db.venuePhoto.createMany({
              data: galleryUrls.map((url, idx) => ({
                venueId: venue.id,
                url,
                sortOrder: idx,
              })),
            }),
          ]
        : []),
    ]);

    await db.venueAuditLog.create({
      data: {
        venueId: venue.id,
        actorId: user.id,
        action: "OWNER_UPDATED_MEDIA",
        details: {
          galleryCount: galleryUrls.length,
          videoCount: videoUrls.length,
          floorPlanCount: floorPlanUrls.length,
          brochureCount: brochureUrls.length,
        },
      },
    });

    revalidatePath(`/venues/dashboard/${venue.id}`);
    revalidatePath(venueSeoPath(venue));
    return { success: "Venue media, floor plans, and brochures saved." };
  } catch (error) {
    return fieldError(error);
  }
}
