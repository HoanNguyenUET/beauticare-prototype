function stripVietnameseDiacritics(value: string) {
  return value
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function normalizeStaffUsernamePart(name: string) {
  const normalized = stripVietnameseDiacritics(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_")
    .slice(0, 20)
    .replace(/_+$/g, "");

  return normalized || "staff";
}

export function generateStaffUsername(
  salonCode: string,
  staffName: string,
  existingUsernames: Iterable<string>
) {
  const normalizedSalonCode = salonCode.toUpperCase();
  const namePart = normalizeStaffUsernamePart(staffName);
  const baseUsername = `${normalizedSalonCode}_${namePart}`;
  const taken = new Set(Array.from(existingUsernames, (username) => username.toLowerCase()));

  if (!taken.has(baseUsername.toLowerCase())) {
    return baseUsername;
  }

  for (let sequence = 1; sequence <= 999; sequence += 1) {
    const candidate = `${baseUsername}${sequence}`;

    if (!taken.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  throw new Error(`No available username remains for ${baseUsername}.`);
}

