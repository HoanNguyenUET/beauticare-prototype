import { DayOfWeek, MembershipTierCondition, TipPolicyType } from "@prisma/client";

export type BusinessHourRangeInput = {
  startMinutes: number;
  endMinutes: number;
};

export type BusinessHourDayInput = {
  dayOfWeek: DayOfWeek;
  isClosed: boolean;
  ranges: BusinessHourRangeInput[];
};

export type ValidationResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

export const orderedDays = [
  DayOfWeek.MON,
  DayOfWeek.TUE,
  DayOfWeek.WED,
  DayOfWeek.THU,
  DayOfWeek.FRI,
  DayOfWeek.SAT,
  DayOfWeek.SUN
] as const;

export const dayLabels: Record<DayOfWeek, string> = {
  [DayOfWeek.MON]: "Thứ 2",
  [DayOfWeek.TUE]: "Thứ 3",
  [DayOfWeek.WED]: "Thứ 4",
  [DayOfWeek.THU]: "Thứ 5",
  [DayOfWeek.FRI]: "Thứ 6",
  [DayOfWeek.SAT]: "Thứ 7",
  [DayOfWeek.SUN]: "Chủ nhật"
};

export const socialPlatforms = ["instagram", "facebook", "tiktok", "zalo"] as const;
export type SocialPlatform = (typeof socialPlatforms)[number];
export type SocialLinks = Partial<Record<SocialPlatform, string>>;

const socialDomains: Record<SocialPlatform, string> = {
  instagram: "instagram.com",
  facebook: "facebook.com",
  tiktok: "tiktok.com",
  zalo: "zalo.me"
};

export const defaultMembershipTiers = [
  {
    name: "Silver",
    benefits: "Tích điểm cơ bản",
    conditionType: MembershipTierCondition.TOTAL_SPEND_CENTS,
    spendThresholdCents: 0,
    visitThreshold: null,
    sortOrder: 1
  },
  {
    name: "Gold",
    benefits: "Tích điểm 1.5x, ưu tiên đặt lịch",
    conditionType: MembershipTierCondition.TOTAL_SPEND_CENTS,
    spendThresholdCents: 5_000_000,
    visitThreshold: null,
    sortOrder: 2
  },
  {
    name: "Platinum",
    benefits: "Tích điểm 2x, ưu tiên, quà sinh nhật",
    conditionType: MembershipTierCondition.TOTAL_SPEND_CENTS,
    spendThresholdCents: 10_000_000,
    visitThreshold: null,
    sortOrder: 3
  }
] as const;

export function defaultBusinessHours(): BusinessHourDayInput[] {
  return orderedDays.map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    ranges: [{ startMinutes: 9 * 60, endMinutes: 18 * 60 }]
  }));
}

export function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function timeToMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatRateBps(rateBps: number) {
  return `${(rateBps / 100).toFixed(2)}%`;
}

export function formatMoneyCents(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(cents / 100);
}

export function validateBusinessHours(days: readonly BusinessHourDayInput[]): ValidationResult {
  const seen = new Set<DayOfWeek>();

  if (days.length !== orderedDays.length) {
    return { ok: false, message: "Phải cấu hình đủ 7 ngày trong tuần." };
  }

  for (const day of days) {
    if (!orderedDays.includes(day.dayOfWeek)) {
      return { ok: false, message: "Ngày trong tuần không hợp lệ." };
    }

    if (seen.has(day.dayOfWeek)) {
      return { ok: false, message: `${dayLabels[day.dayOfWeek]} bị trùng cấu hình.` };
    }

    seen.add(day.dayOfWeek);

    if (day.isClosed) {
      if (day.ranges.length > 0) {
        return { ok: false, message: `${dayLabels[day.dayOfWeek]} đã đóng cửa nên không cần ca làm.` };
      }
      continue;
    }

    if (day.ranges.length < 1) {
      return { ok: false, message: `${dayLabels[day.dayOfWeek]} cần ít nhất 1 ca mở cửa.` };
    }

    if (day.ranges.length > 3) {
      return { ok: false, message: `${dayLabels[day.dayOfWeek]} chỉ được tối đa 3 ca.` };
    }

    const sortedRanges = [...day.ranges].sort((left, right) => left.startMinutes - right.startMinutes);

    for (let index = 0; index < sortedRanges.length; index += 1) {
      const range = sortedRanges[index];

      if (
        !Number.isInteger(range.startMinutes) ||
        !Number.isInteger(range.endMinutes) ||
        range.startMinutes < 0 ||
        range.endMinutes > 1440
      ) {
        return { ok: false, message: "Giờ mở cửa phải nằm trong ngày." };
      }

      if (range.endMinutes <= range.startMinutes) {
        return { ok: false, message: "Giờ mở cửa phải trước giờ đóng cửa." };
      }

      const nextRange = sortedRanges[index + 1];

      if (nextRange && range.endMinutes > nextRange.startMinutes) {
        return { ok: false, message: "Các ca làm việc không được trùng giờ." };
      }
    }
  }

  return { ok: true };
}

export function validateRateBps(rateBps: number, label: string): ValidationResult {
  if (!Number.isInteger(rateBps) || rateBps < 0 || rateBps > 10000) {
    return { ok: false, message: `${label} phải từ 0% đến 100%.` };
  }

  return { ok: true };
}

export function validateCents(amountCents: number, label: string): ValidationResult {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    return { ok: false, message: `${label} không hợp lệ.` };
  }

  return { ok: true };
}

export function validateSocialLinks(links: SocialLinks): ValidationResult {
  for (const platform of socialPlatforms) {
    const url = links[platform];

    if (!url) {
      continue;
    }

    let parsed: URL;

    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, message: "URL mạng xã hội không đúng định dạng." };
    }

    if (parsed.protocol !== "https:") {
      return { ok: false, message: "URL phải bắt đầu bằng https://." };
    }

    if (!parsed.hostname.toLowerCase().includes(socialDomains[platform])) {
      return { ok: false, message: `URL không hợp lệ cho ${platform}.` };
    }
  }

  return { ok: true };
}

export function validateTipPolicy(input: {
  type: TipPolicyType;
  techPercentage?: number | null;
  customDescription?: string | null;
}): ValidationResult {
  if (input.type === TipPolicyType.TECH_100) {
    return { ok: true };
  }

  if (input.type === TipPolicyType.SPLIT) {
    const techPercentage = input.techPercentage;

    if (
      techPercentage === null ||
      techPercentage === undefined ||
      !Number.isInteger(techPercentage) ||
      techPercentage < 0 ||
      techPercentage > 100
    ) {
      return { ok: false, message: "Tỷ lệ cho thợ phải từ 0% đến 100%." };
    }

    return { ok: true };
  }

  if (!input.customDescription || input.customDescription.length > 500) {
    return { ok: false, message: "Mô tả chính sách tip là bắt buộc và tối đa 500 ký tự." };
  }

  return { ok: true };
}

export function validateBookingPolicy(input: {
  bufferMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowMinutes: number;
  noShowThresholdCount: number;
  noShowFeeCents: number;
  slotIntervalMinutes: number;
}): ValidationResult {
  if (!Number.isInteger(input.bufferMinutes) || input.bufferMinutes < 1) {
    return { ok: false, message: "Thời gian buffer phải ít nhất 1 phút." };
  }

  if (!Number.isInteger(input.maxAdvanceDays) || input.maxAdvanceDays < 1) {
    return { ok: false, message: "Số ngày đặt trước phải ít nhất 1 ngày." };
  }

  if (!Number.isInteger(input.cancellationWindowMinutes) || input.cancellationWindowMinutes < 0) {
    return { ok: false, message: "Thời hạn hủy lịch không hợp lệ." };
  }

  if (!Number.isInteger(input.noShowThresholdCount) || input.noShowThresholdCount < 0) {
    return { ok: false, message: "Số lần no-show không hợp lệ." };
  }

  const feeValidation = validateCents(input.noShowFeeCents, "Phí no-show");

  if (!feeValidation.ok) {
    return feeValidation;
  }

  if (!Number.isInteger(input.slotIntervalMinutes) || input.slotIntervalMinutes < 5) {
    return { ok: false, message: "Khoảng cách slot phải ít nhất 5 phút." };
  }

  return { ok: true };
}
