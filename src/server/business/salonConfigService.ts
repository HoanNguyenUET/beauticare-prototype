import {
  DayOfWeek,
  MembershipTierCondition,
  TipPolicyType,
  type BusinessHour,
  type Prisma
} from "@prisma/client";
import type { NextRequest } from "next/server";
import {
  defaultBusinessHours,
  formatMoneyCents,
  formatRateBps,
  orderedDays,
  socialPlatforms,
  validateBookingPolicy,
  validateBusinessHours,
  validateCents,
  validateRateBps,
  validateSocialLinks,
  validateTipPolicy,
  type BusinessHourDayInput,
  type SocialLinks
} from "@/src/domain/salonConfig/validation";
import { createAuditLog } from "@/src/server/audit/createAuditLog";
import { getAuthContextFromRequest, type BusinessAuthContext } from "@/src/server/auth/context";
import { jsonError, jsonOk } from "@/src/server/auth/http";
import {
  getRequestIp,
  normalizePhone,
  optionalStringField,
  readJsonObject,
  stringField
} from "@/src/server/auth/request";
import { prisma } from "@/src/server/db";
import { ensureSalonConfigDefaults } from "./salonConfigDefaults";

type JsonErrorResponse = ReturnType<typeof jsonError>;

type RequireConfigContextResult =
  | {
      context: BusinessAuthContext;
      response: null;
    }
  | {
      context: null;
      response: JsonErrorResponse;
    };

type LocationWithHours = Prisma.LocationGetPayload<{
  include: {
    businessHours: true;
  };
}>;

export type SalonProfileSettings = {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  socialLinks: SocialLinks;
};

export type LocationSettings = {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  timezone: string;
  isPrimary: boolean;
  isActive: boolean;
  taxRateBps: number;
  taxName: string;
  businessHours: BusinessHourDayInput[];
};

export type BookingPolicySettings = {
  id: string;
  bufferMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowMinutes: number;
  noShowThresholdCount: number;
  noShowFeeCents: number;
  slotIntervalMinutes: number;
};

export type TaxLocationSettings = {
  locationId: string;
  locationName: string;
  taxRateBps: number;
  taxName: string;
  displayRate: string;
};

export type TipPolicySettings = {
  id: string;
  type: TipPolicyType;
  techPercentage: number | null;
  customDescription: string | null;
};

export type CommissionDefaultSettings = {
  id: string;
  rateBps: number;
  displayRate: string;
  effectiveDate: string | null;
  note: string | null;
};

export type MembershipTierSettings = {
  id: string;
  name: string;
  benefits: string;
  conditionType: MembershipTierCondition;
  spendThresholdCents: number;
  displaySpendThreshold: string;
  visitThreshold: number | null;
  sortOrder: number;
  isActive: boolean;
};

export type SalonConfigSettings = {
  salon: SalonProfileSettings;
  locations: LocationSettings[];
  bookingPolicy: BookingPolicySettings;
  taxLocations: TaxLocationSettings[];
  tipPolicy: TipPolicySettings;
  commissionDefaultPolicy: CommissionDefaultSettings;
  membershipTiers: MembershipTierSettings[];
};

function permissionDenied() {
  return jsonError(403, "PERMISSION_DENIED", "Bạn không có quyền chỉnh cấu hình salon.");
}

async function requireSalonConfigContext(request: NextRequest): Promise<RequireConfigContextResult> {
  const context = await getAuthContextFromRequest(request);

  if (context?.portal !== "business") {
    return {
      context: null,
      response: jsonError(401, "INVALID_TOKEN", "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.")
    };
  }

  if (!context.permissions.includes("salon.config")) {
    return {
      context: null,
      response: permissionDenied()
    };
  }

  return { context, response: null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseInteger(value: unknown) {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }

  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    return Number(value);
  }

  return Number.NaN;
}

function optionalNullableString(body: Record<string, unknown>, key: string, maxLength: number) {
  const value = optionalStringField(body, key) ?? null;

  if (value && value.length > maxLength) {
    return {
      ok: false as const,
      message: "Nội dung nhập quá dài."
    };
  }

  return {
    ok: true as const,
    value
  };
}

function optionalUrl(body: Record<string, unknown>, key: string) {
  const value = optionalStringField(body, key) ?? null;

  if (!value) {
    return {
      ok: true as const,
      value: null
    };
  }

  try {
    const parsed = new URL(value);

    if (parsed.protocol !== "https:") {
      return {
        ok: false as const,
        message: "URL hình ảnh phải bắt đầu bằng https://."
      };
    }
  } catch {
    return {
      ok: false as const,
      message: "URL hình ảnh không đúng định dạng."
    };
  }

  return {
    ok: true as const,
    value
  };
}

function safeSocialLinks(value: Prisma.JsonValue | null): SocialLinks {
  if (!isRecord(value)) {
    return {};
  }

  const links: SocialLinks = {};

  for (const platform of socialPlatforms) {
    const url = value[platform];

    if (typeof url === "string" && url.trim()) {
      links[platform] = url.trim();
    }
  }

  return links;
}

function parseSocialLinks(body: Record<string, unknown>) {
  const raw = body.socialLinks;

  if (!isRecord(raw)) {
    return {
      ok: true as const,
      value: {} satisfies SocialLinks
    };
  }

  const links: SocialLinks = {};

  for (const platform of socialPlatforms) {
    const value = raw[platform];

    if (typeof value === "string" && value.trim()) {
      links[platform] = value.trim();
    }
  }

  const validation = validateSocialLinks(links);

  if (!validation.ok) {
    return {
      ok: false as const,
      message: validation.message
    };
  }

  return {
    ok: true as const,
    value: links
  };
}

function parseDayOfWeek(value: unknown): DayOfWeek | null {
  if (typeof value !== "string") {
    return null;
  }

  return orderedDays.includes(value as DayOfWeek) ? (value as DayOfWeek) : null;
}

function parseBusinessHours(value: unknown) {
  if (!Array.isArray(value)) {
    return {
      ok: false as const,
      message: "Giờ mở cửa không đúng định dạng."
    };
  }

  const days: BusinessHourDayInput[] = [];

  for (const rawDay of value) {
    if (!isRecord(rawDay)) {
      return {
        ok: false as const,
        message: "Giờ mở cửa không đúng định dạng."
      };
    }

    const dayOfWeek = parseDayOfWeek(rawDay.dayOfWeek);

    if (!dayOfWeek || typeof rawDay.isClosed !== "boolean" || !Array.isArray(rawDay.ranges)) {
      return {
        ok: false as const,
        message: "Giờ mở cửa không đúng định dạng."
      };
    }

    const ranges = rawDay.ranges.map((rawRange) => {
      if (!isRecord(rawRange)) {
        return null;
      }

      return {
        startMinutes: parseInteger(rawRange.startMinutes),
        endMinutes: parseInteger(rawRange.endMinutes)
      };
    });

    if (ranges.some((range) => range === null)) {
      return {
        ok: false as const,
        message: "Giờ mở cửa không đúng định dạng."
      };
    }

    days.push({
      dayOfWeek,
      isClosed: rawDay.isClosed,
      ranges: ranges as Array<{ startMinutes: number; endMinutes: number }>
    });
  }

  const validation = validateBusinessHours(days);

  if (!validation.ok) {
    return {
      ok: false as const,
      message: validation.message
    };
  }

  return {
    ok: true as const,
    value: days
  };
}

function serializeBusinessHours(hours: BusinessHour[]): BusinessHourDayInput[] {
  const defaultDays = defaultBusinessHours();

  return orderedDays.map((dayOfWeek) => {
    const dayRows = hours
      .filter((hour) => hour.dayOfWeek === dayOfWeek)
      .sort((left, right) => left.sortOrder - right.sortOrder);

    if (dayRows.length === 0) {
      return defaultDays.find((day) => day.dayOfWeek === dayOfWeek)!;
    }

    if (dayRows.some((hour) => hour.isClosed)) {
      return {
        dayOfWeek,
        isClosed: true,
        ranges: []
      };
    }

    return {
      dayOfWeek,
      isClosed: false,
      ranges: dayRows
        .filter((hour) => hour.startMinutes !== null && hour.endMinutes !== null)
        .map((hour) => ({
          startMinutes: hour.startMinutes ?? 0,
          endMinutes: hour.endMinutes ?? 0
        }))
    };
  });
}

function businessHourCreateRows(locationId: string, days: readonly BusinessHourDayInput[]) {
  const rows: Prisma.BusinessHourCreateManyInput[] = [];

  for (const day of days) {
    if (day.isClosed) {
      rows.push({
        locationId,
        dayOfWeek: day.dayOfWeek,
        isClosed: true,
        startMinutes: null,
        endMinutes: null,
        sortOrder: 0
      });
      continue;
    }

    for (const [index, range] of [...day.ranges]
      .sort((left, right) => left.startMinutes - right.startMinutes)
      .entries()) {
      rows.push({
        locationId,
        dayOfWeek: day.dayOfWeek,
        isClosed: false,
        startMinutes: range.startMinutes,
        endMinutes: range.endMinutes,
        sortOrder: index
      });
    }
  }

  return rows;
}

async function replaceBusinessHours(
  client: Prisma.TransactionClient,
  locationId: string,
  days: readonly BusinessHourDayInput[]
) {
  await client.businessHour.deleteMany({
    where: {
      locationId
    }
  });

  await client.businessHour.createMany({
    data: businessHourCreateRows(locationId, days)
  });
}

function serializeProfile(
  salon: Pick<
    Prisma.SalonGetPayload<Record<string, never>>,
    "id" | "code" | "name" | "address" | "phone" | "description" | "logoUrl" | "coverImageUrl" | "socialLinks"
  >
): SalonProfileSettings {
  return {
    id: salon.id,
    code: salon.code,
    name: salon.name,
    address: salon.address ?? "",
    phone: salon.phone,
    description: salon.description,
    logoUrl: salon.logoUrl,
    coverImageUrl: salon.coverImageUrl,
    socialLinks: safeSocialLinks(salon.socialLinks)
  };
}

function serializeLocation(location: LocationWithHours): LocationSettings {
  return {
    id: location.id,
    name: location.name,
    address: location.address,
    phone: location.phone,
    timezone: location.timezone,
    isPrimary: location.isPrimary,
    isActive: location.isActive,
    taxRateBps: location.taxRateBps,
    taxName: location.taxName,
    businessHours: serializeBusinessHours(location.businessHours)
  };
}

function serializeBookingPolicy(policy: Prisma.BookingPolicyGetPayload<Record<string, never>>): BookingPolicySettings {
  return {
    id: policy.id,
    bufferMinutes: policy.bufferMinutes,
    maxAdvanceDays: policy.maxAdvanceDays,
    cancellationWindowMinutes: policy.cancellationWindowMinutes,
    noShowThresholdCount: policy.noShowThresholdCount,
    noShowFeeCents: policy.noShowFeeCents,
    slotIntervalMinutes: policy.slotIntervalMinutes
  };
}

function serializeTipPolicy(policy: Prisma.TipPolicyGetPayload<Record<string, never>>): TipPolicySettings {
  return {
    id: policy.id,
    type: policy.type,
    techPercentage: policy.techPercentage,
    customDescription: policy.customDescription
  };
}

function serializeCommissionPolicy(
  policy: Prisma.CommissionDefaultPolicyGetPayload<Record<string, never>>
): CommissionDefaultSettings {
  return {
    id: policy.id,
    rateBps: policy.rateBps,
    displayRate: formatRateBps(policy.rateBps),
    effectiveDate: policy.effectiveDate?.toISOString().slice(0, 10) ?? null,
    note: policy.note
  };
}

function serializeMembershipTier(
  tier: Prisma.MembershipTierGetPayload<Record<string, never>>
): MembershipTierSettings {
  return {
    id: tier.id,
    name: tier.name,
    benefits: tier.benefits,
    conditionType: tier.conditionType,
    spendThresholdCents: tier.spendThresholdCents,
    displaySpendThreshold: formatMoneyCents(tier.spendThresholdCents),
    visitThreshold: tier.visitThreshold,
    sortOrder: tier.sortOrder,
    isActive: tier.isActive
  };
}

async function fetchSalonConfigSettings(salonId: string): Promise<SalonConfigSettings> {
  const salon = await prisma.salon.findUniqueOrThrow({
    where: {
      id: salonId
    },
    include: {
      locations: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        include: {
          businessHours: true
        }
      },
      bookingPolicy: true,
      tipPolicy: true,
      commissionDefaultPolicy: true,
      membershipTiers: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
      }
    }
  });

  await ensureSalonConfigDefaults(prisma, {
    salonId,
    locationIds: salon.locations.map((location) => location.id)
  });

  const refreshed = await prisma.salon.findUniqueOrThrow({
    where: {
      id: salonId
    },
    include: {
      locations: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        include: {
          businessHours: true
        }
      },
      bookingPolicy: true,
      tipPolicy: true,
      commissionDefaultPolicy: true,
      membershipTiers: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
      }
    }
  });

  if (
    !refreshed.bookingPolicy ||
    !refreshed.tipPolicy ||
    !refreshed.commissionDefaultPolicy
  ) {
    throw new Error("Salon config defaults were not created.");
  }

  return {
    salon: serializeProfile(refreshed),
    locations: refreshed.locations.map(serializeLocation),
    bookingPolicy: serializeBookingPolicy(refreshed.bookingPolicy),
    taxLocations: refreshed.locations.map((location) => ({
      locationId: location.id,
      locationName: location.name,
      taxRateBps: location.taxRateBps,
      taxName: location.taxName,
      displayRate: formatRateBps(location.taxRateBps)
    })),
    tipPolicy: serializeTipPolicy(refreshed.tipPolicy),
    commissionDefaultPolicy: serializeCommissionPolicy(refreshed.commissionDefaultPolicy),
    membershipTiers: refreshed.membershipTiers.map(serializeMembershipTier)
  };
}

export async function getSalonConfigSettingsForSalon(salonId: string) {
  return fetchSalonConfigSettings(salonId);
}

function validateProfileInput(body: Record<string, unknown>) {
  const name = stringField(body, "name");
  const address = stringField(body, "address");
  const phoneInput = stringField(body, "phone");
  const phone = phoneInput ? normalizePhone(phoneInput) : null;
  const description = optionalNullableString(body, "description", 500);
  const logoUrl = optionalUrl(body, "logoUrl");
  const coverImageUrl = optionalUrl(body, "coverImageUrl");
  const socialLinks = parseSocialLinks(body);

  if (name.length < 2 || name.length > 100) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Tên salon là bắt buộc.") };
  }

  if (address.length < 5 || address.length > 200) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Địa chỉ salon là bắt buộc.") };
  }

  if (phoneInput && phone?.length !== 10) {
    return { ok: false as const, response: jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.") };
  }

  if (!description.ok || !logoUrl.ok || !coverImageUrl.ok || !socialLinks.ok) {
    return {
      ok: false as const,
      response: jsonError(
        422,
        "INVALID_INPUT",
        (!description.ok && description.message) ||
          (!logoUrl.ok && logoUrl.message) ||
          (!coverImageUrl.ok && coverImageUrl.message) ||
          (!socialLinks.ok && socialLinks.message) ||
          "Thông tin salon không hợp lệ."
      )
    };
  }

  return {
    ok: true as const,
    data: {
      name,
      address,
      phone,
      description: description.value,
      logoUrl: logoUrl.value,
      coverImageUrl: coverImageUrl.value,
      socialLinks: socialLinks.value
    }
  };
}

function validateLocationInput(body: Record<string, unknown>) {
  const name = stringField(body, "name");
  const address = stringField(body, "address");
  const phoneInput = stringField(body, "phone");
  const phone = phoneInput ? normalizePhone(phoneInput) : null;
  const timezone = stringField(body, "timezone") || "America/Los_Angeles";
  const isActive = typeof body.isActive === "boolean" ? body.isActive : true;
  const businessHours =
    body.businessHours === undefined ? null : parseBusinessHours(body.businessHours);

  if (name.length < 2 || name.length > 100) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Tên chi nhánh là bắt buộc.") };
  }

  if (address.length < 5 || address.length > 200) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Địa chỉ chi nhánh là bắt buộc.") };
  }

  if (phoneInput && phone?.length !== 10) {
    return { ok: false as const, response: jsonError(422, "INVALID_PHONE", "Số điện thoại không đúng định dạng.") };
  }

  if (timezone.length > 64) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Timezone không hợp lệ.") };
  }

  if (businessHours && !businessHours.ok) {
    return { ok: false as const, response: jsonError(422, "INVALID_HOURS", businessHours.message) };
  }

  return {
    ok: true as const,
    data: {
      name,
      address,
      phone,
      timezone,
      isActive,
      businessHours: businessHours?.ok ? businessHours.value : null
    }
  };
}

function parseBookingPolicyInput(body: Record<string, unknown>) {
  const data = {
    bufferMinutes: parseInteger(body.bufferMinutes),
    maxAdvanceDays: parseInteger(body.maxAdvanceDays),
    cancellationWindowMinutes: parseInteger(body.cancellationWindowMinutes),
    noShowThresholdCount: parseInteger(body.noShowThresholdCount),
    noShowFeeCents: parseInteger(body.noShowFeeCents),
    slotIntervalMinutes: parseInteger(body.slotIntervalMinutes)
  };
  const validation = validateBookingPolicy(data);

  if (!validation.ok) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", validation.message) };
  }

  return {
    ok: true as const,
    data
  };
}

function parseTipPolicyInput(body: Record<string, unknown>) {
  const typeInput = stringField(body, "type");
  const type = Object.values(TipPolicyType).includes(typeInput as TipPolicyType)
    ? (typeInput as TipPolicyType)
    : null;
  const techPercentage =
    body.techPercentage === undefined || body.techPercentage === null || body.techPercentage === ""
      ? null
      : parseInteger(body.techPercentage);
  const customDescription = optionalStringField(body, "customDescription") ?? null;

  if (!type) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Chính sách tip không hợp lệ.") };
  }

  const validation = validateTipPolicy({
    type,
    techPercentage,
    customDescription
  });

  if (!validation.ok) {
    return { ok: false as const, response: jsonError(422, "INVALID_INPUT", validation.message) };
  }

  return {
    ok: true as const,
    data: {
      type,
      techPercentage: type === TipPolicyType.SPLIT ? techPercentage : null,
      customDescription: type === TipPolicyType.CUSTOM ? customDescription : null
    }
  };
}

function parseMembershipTierInput(body: Record<string, unknown>, partial = false) {
  const name = stringField(body, "name");
  const benefits = stringField(body, "benefits");
  const conditionTypeInput = stringField(body, "conditionType");
  const conditionType = Object.values(MembershipTierCondition).includes(
    conditionTypeInput as MembershipTierCondition
  )
    ? (conditionTypeInput as MembershipTierCondition)
    : MembershipTierCondition.TOTAL_SPEND_CENTS;
  const spendThresholdCents =
    body.spendThresholdCents === undefined ? Number.NaN : parseInteger(body.spendThresholdCents);
  const visitThreshold =
    body.visitThreshold === undefined || body.visitThreshold === null || body.visitThreshold === ""
      ? null
      : parseInteger(body.visitThreshold);
  const isActive = typeof body.isActive === "boolean" ? body.isActive : undefined;

  if (!partial || name) {
    if (name.length < 2 || name.length > 80) {
      return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Tên hạng thành viên là bắt buộc.") };
    }
  }

  if (!partial || benefits) {
    if (benefits.length < 2 || benefits.length > 500) {
      return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Quyền lợi hạng là bắt buộc.") };
    }
  }

  if (!partial || body.spendThresholdCents !== undefined) {
    const validation = validateCents(spendThresholdCents, "Điều kiện doanh thu");

    if (!validation.ok) {
      return { ok: false as const, response: jsonError(422, "INVALID_INPUT", validation.message) };
    }
  }

  if (conditionType === MembershipTierCondition.TOTAL_VISITS) {
    if (!Number.isInteger(visitThreshold) || visitThreshold === null || visitThreshold < 0) {
      return { ok: false as const, response: jsonError(422, "INVALID_INPUT", "Điều kiện số lần ghé không hợp lệ.") };
    }
  }

  return {
    ok: true as const,
    data: {
      ...(name ? { name } : {}),
      ...(benefits ? { benefits } : {}),
      conditionType,
      ...(Number.isInteger(spendThresholdCents) ? { spendThresholdCents } : {}),
      visitThreshold: conditionType === MembershipTierCondition.TOTAL_VISITS ? visitThreshold : null,
      ...(isActive === undefined ? {} : { isActive })
    }
  };
}

export async function getSalonProfile(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({ salon: settings.salon });
}

export async function updateSalonProfile(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = validateProfileInput(body);

  if (!input.ok) {
    return input.response;
  }

  const before = await prisma.salon.findUniqueOrThrow({
    where: { id: auth.context.salon.id }
  });

  const salon = await prisma.$transaction(async (tx) => {
    const updated = await tx.salon.update({
      where: { id: auth.context.salon.id },
      data: {
        name: input.data.name,
        address: input.data.address,
        phone: input.data.phone,
        description: input.data.description,
        logoUrl: input.data.logoUrl,
        coverImageUrl: input.data.coverImageUrl,
        socialLinks: input.data.socialLinks
      }
    });

    await createAuditLog(tx, {
      actorId: auth.context.account.id,
      action: "SALON_PROFILE_UPDATE",
      target: {
        type: "Salon",
        id: updated.id
      },
      before: serializeProfile(before),
      after: serializeProfile(updated),
      ipAddress: getRequestIp(request)
    });

    return updated;
  });

  return jsonOk({ salon: serializeProfile(salon) });
}

export async function listLocations(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({ locations: settings.locations });
}

export async function createLocation(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = validateLocationInput(body);

  if (!input.ok) {
    return input.response;
  }

  try {
    const location = await prisma.$transaction(async (tx) => {
      const created = await tx.location.create({
        data: {
          salonId: auth.context.salon.id,
          name: input.data.name,
          address: input.data.address,
          phone: input.data.phone,
          timezone: input.data.timezone,
          isActive: input.data.isActive,
          isPrimary: false,
          taxName: "Sales Tax",
          taxRateBps: 0
        },
        include: {
          businessHours: true
        }
      });

      await replaceBusinessHours(
        tx,
        created.id,
        input.data.businessHours ?? defaultBusinessHours()
      );

      await createAuditLog(tx, {
        actorId: auth.context.account.id,
        action: "LOCATION_CREATE",
        target: {
          type: "Location",
          id: created.id
        },
        after: {
          name: created.name,
          address: created.address,
          phone: created.phone,
          timezone: created.timezone,
          isActive: created.isActive
        },
        ipAddress: getRequestIp(request)
      });

      return tx.location.findUniqueOrThrow({
        where: {
          id: created.id
        },
        include: {
          businessHours: true
        }
      });
    });

    return jsonOk({ location: serializeLocation(location) }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError(409, "LOCATION_EXISTS", "Tên chi nhánh đã tồn tại trong salon.");
    }

    throw error;
  }
}

export async function updateLocation(request: NextRequest, locationId: string) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = validateLocationInput(body);

  if (!input.ok) {
    return input.response;
  }

  const existing = await prisma.location.findFirst({
    where: {
      id: locationId,
      salonId: auth.context.salon.id
    },
    include: {
      businessHours: true
    }
  });

  if (!existing) {
    return jsonError(404, "LOCATION_NOT_FOUND", "Không tìm thấy chi nhánh.");
  }

  if (!input.data.isActive && existing.isActive) {
    const activeCount = await prisma.location.count({
      where: {
        salonId: auth.context.salon.id,
        isActive: true,
        id: {
          not: locationId
        }
      }
    });

    if (activeCount === 0) {
      return jsonError(422, "LAST_ACTIVE_LOCATION", "Salon cần ít nhất một chi nhánh đang hoạt động.");
    }
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const location = await tx.location.update({
        where: {
          id: locationId
        },
        data: {
          name: input.data.name,
          address: input.data.address,
          phone: input.data.phone,
          timezone: input.data.timezone,
          isActive: input.data.isActive
        },
        include: {
          businessHours: true
        }
      });

      if (input.data.businessHours) {
        await replaceBusinessHours(tx, location.id, input.data.businessHours);
      }

      const refreshed = await tx.location.findUniqueOrThrow({
        where: {
          id: location.id
        },
        include: {
          businessHours: true
        }
      });

      await createAuditLog(tx, {
        actorId: auth.context.account.id,
        action: input.data.businessHours ? "LOCATION_HOURS_UPDATE" : "LOCATION_UPDATE",
        target: {
          type: "Location",
          id: refreshed.id
        },
        before: serializeLocation(existing),
        after: serializeLocation(refreshed),
        ipAddress: getRequestIp(request)
      });

      return refreshed;
    });

    return jsonOk({ location: serializeLocation(updated) });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError(409, "LOCATION_EXISTS", "Tên chi nhánh đã tồn tại trong salon.");
    }

    throw error;
  }
}

export async function getBookingSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({ bookingPolicy: settings.bookingPolicy });
}

export async function updateBookingSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = parseBookingPolicyInput(body);

  if (!input.ok) {
    return input.response;
  }

  const before = await prisma.bookingPolicy.upsert({
    where: { salonId: auth.context.salon.id },
    update: {},
    create: {
      salonId: auth.context.salon.id
    }
  });

  const policy = await prisma.$transaction(async (tx) => {
    const updated = await tx.bookingPolicy.update({
      where: {
        salonId: auth.context.salon.id
      },
      data: input.data
    });

    await createAuditLog(tx, {
      actorId: auth.context.account.id,
      action: "BOOKING_POLICY_UPDATE",
      target: {
        type: "BookingPolicy",
        id: updated.id
      },
      before: serializeBookingPolicy(before),
      after: serializeBookingPolicy(updated),
      ipAddress: getRequestIp(request),
      metadata: {
        note: "Config-only trong Prompt 8; chưa áp phí hoặc chặn booking tự động."
      }
    });

    return updated;
  });

  return jsonOk({ bookingPolicy: serializeBookingPolicy(policy) });
}

export async function getTaxSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({ locations: settings.taxLocations });
}

export async function updateTaxSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const rawConfigs = body.configs;

  if (!Array.isArray(rawConfigs) || rawConfigs.length === 0) {
    return jsonError(422, "INVALID_INPUT", "Cần ít nhất một chi nhánh để lưu thuế.");
  }

  const configs = rawConfigs.map((rawConfig) => {
    if (!isRecord(rawConfig)) {
      return null;
    }

    return {
      locationId: stringField(rawConfig, "locationId"),
      taxRateBps: parseInteger(rawConfig.taxRateBps),
      taxName: stringField(rawConfig, "taxName") || "Sales Tax"
    };
  });

  if (configs.some((config) => config === null)) {
    return jsonError(422, "INVALID_INPUT", "Cấu hình thuế không đúng định dạng.");
  }

  const normalizedConfigs = configs as Array<{
    locationId: string;
    taxRateBps: number;
    taxName: string;
  }>;

  for (const config of normalizedConfigs) {
    if (!config.locationId || config.taxName.length > 80) {
      return jsonError(422, "INVALID_INPUT", "Tên thuế hoặc chi nhánh không hợp lệ.");
    }

    const validation = validateRateBps(config.taxRateBps, "Thuế suất");

    if (!validation.ok) {
      return jsonError(422, "INVALID_INPUT", validation.message);
    }
  }

  const locations = await prisma.location.findMany({
    where: {
      salonId: auth.context.salon.id,
      id: {
        in: normalizedConfigs.map((config) => config.locationId)
      }
    },
    include: {
      businessHours: true
    }
  });

  if (locations.length !== normalizedConfigs.length) {
    return jsonError(404, "LOCATION_NOT_FOUND", "Một chi nhánh không thuộc salon này.");
  }

  const updatedLocations = await prisma.$transaction(async (tx) => {
    for (const config of normalizedConfigs) {
      await tx.location.update({
        where: {
          id: config.locationId
        },
        data: {
          taxRateBps: config.taxRateBps,
          taxName: config.taxName
        }
      });
    }

    const refreshed = await tx.location.findMany({
      where: {
        salonId: auth.context.salon.id,
        id: {
          in: normalizedConfigs.map((config) => config.locationId)
        }
      },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      include: {
        businessHours: true
      }
    });

    await createAuditLog(tx, {
      actorId: auth.context.account.id,
      action: "TAX_POLICY_UPDATE",
      target: {
        type: "Salon",
        id: auth.context.salon.id
      },
      before: locations.map(serializeLocation),
      after: refreshed.map(serializeLocation),
      ipAddress: getRequestIp(request),
      metadata: {
        note: "Giá dịch vụ và booking snapshot là pre-tax; tax tính ở checkout."
      }
    });

    return refreshed;
  });

  return jsonOk({
    locations: updatedLocations.map((location) => ({
      locationId: location.id,
      locationName: location.name,
      taxRateBps: location.taxRateBps,
      taxName: location.taxName,
      displayRate: formatRateBps(location.taxRateBps)
    }))
  });
}

export async function getTipSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({
    tipPolicy: settings.tipPolicy,
    commissionDefaultPolicy: settings.commissionDefaultPolicy
  });
}

export async function updateTipSettings(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = parseTipPolicyInput(body);

  if (!input.ok) {
    return input.response;
  }

  const before = await prisma.tipPolicy.upsert({
    where: { salonId: auth.context.salon.id },
    update: {},
    create: {
      salonId: auth.context.salon.id
    }
  });

  const policy = await prisma.$transaction(async (tx) => {
    const updated = await tx.tipPolicy.update({
      where: {
        salonId: auth.context.salon.id
      },
      data: input.data
    });

    await createAuditLog(tx, {
      actorId: auth.context.account.id,
      action: "TIP_POLICY_UPDATE",
      target: {
        type: "TipPolicy",
        id: updated.id
      },
      before: serializeTipPolicy(before),
      after: serializeTipPolicy(updated),
      ipAddress: getRequestIp(request)
    });

    return updated;
  });

  return jsonOk({ tipPolicy: serializeTipPolicy(policy) });
}

export async function listMembershipTiers(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const settings = await fetchSalonConfigSettings(auth.context.salon.id);
  return jsonOk({ membershipTiers: settings.membershipTiers });
}

export async function createMembershipTier(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const input = parseMembershipTierInput(body);

  if (!input.ok) {
    return input.response;
  }

  try {
    const tier = await prisma.$transaction(async (tx) => {
      const maxTier = await tx.membershipTier.findFirst({
        where: {
          salonId: auth.context.salon.id
        },
        orderBy: {
          sortOrder: "desc"
        }
      });
      const created = await tx.membershipTier.create({
        data: {
          salonId: auth.context.salon.id,
          name: input.data.name ?? "",
          benefits: input.data.benefits ?? "",
          conditionType: input.data.conditionType,
          spendThresholdCents: input.data.spendThresholdCents ?? 0,
          visitThreshold: input.data.visitThreshold,
          sortOrder: (maxTier?.sortOrder ?? 0) + 1,
          isActive: input.data.isActive ?? true
        }
      });

      await createAuditLog(tx, {
        actorId: auth.context.account.id,
        action: "MEMBERSHIP_TIER_CREATE",
        target: {
          type: "MembershipTier",
          id: created.id
        },
        after: serializeMembershipTier(created),
        ipAddress: getRequestIp(request)
      });

      return created;
    });

    return jsonOk({ membershipTier: serializeMembershipTier(tier) }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError(409, "MEMBERSHIP_TIER_EXISTS", "Tên hoặc thứ tự hạng thành viên đã tồn tại.");
    }

    throw error;
  }
}

export async function updateMembershipTier(request: NextRequest) {
  const auth = await requireSalonConfigContext(request);

  if (!auth.context) {
    return auth.response;
  }

  const body = await readJsonObject(request);
  const tierId = stringField(body, "tierId");

  if (!tierId) {
    return jsonError(422, "INVALID_INPUT", "Thiếu hạng thành viên cần sửa.");
  }

  const input = parseMembershipTierInput(body, true);

  if (!input.ok) {
    return input.response;
  }

  const existing = await prisma.membershipTier.findFirst({
    where: {
      id: tierId,
      salonId: auth.context.salon.id
    }
  });

  if (!existing) {
    return jsonError(404, "MEMBERSHIP_TIER_NOT_FOUND", "Không tìm thấy hạng thành viên.");
  }

  if (input.data.isActive === false && existing.isActive) {
    const activeCount = await prisma.membershipTier.count({
      where: {
        salonId: auth.context.salon.id,
        isActive: true,
        id: {
          not: existing.id
        }
      }
    });

    if (activeCount === 0) {
      return jsonError(422, "LAST_ACTIVE_TIER", "Salon cần ít nhất một hạng thành viên đang bật.");
    }
  }

  try {
    const tier = await prisma.$transaction(async (tx) => {
      const updated = await tx.membershipTier.update({
        where: {
          id: existing.id
        },
        data: input.data
      });

      await createAuditLog(tx, {
        actorId: auth.context.account.id,
        action: "MEMBERSHIP_TIER_UPDATE",
        target: {
          type: "MembershipTier",
          id: updated.id
        },
        before: serializeMembershipTier(existing),
        after: serializeMembershipTier(updated),
        ipAddress: getRequestIp(request)
      });

      return updated;
    });

    return jsonOk({ membershipTier: serializeMembershipTier(tier) });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return jsonError(409, "MEMBERSHIP_TIER_EXISTS", "Tên hoặc thứ tự hạng thành viên đã tồn tại.");
    }

    throw error;
  }
}
