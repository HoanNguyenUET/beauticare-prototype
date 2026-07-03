const DEFAULT_PREFIX = "BC";
const CODE_SEQUENCE_WIDTH = 3;
const MAX_CODE_SEQUENCE = 999;

function stripVietnameseDiacritics(value: string) {
  return value
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function buildSalonCodePrefix(salonName: string) {
  const normalized = stripVietnameseDiacritics(salonName)
    .toUpperCase()
    .replace(/[^A-Z0-9\s]+/g, " ")
    .trim();

  const words = normalized.split(/\s+/).filter(Boolean);
  const prefix =
    words.length >= 2
      ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`
      : words[0]?.slice(0, 2) ?? "";

  return `${prefix}${DEFAULT_PREFIX}`.slice(0, 2);
}

export function generateSalonCode(salonName: string, existingCodes: Iterable<string>) {
  const prefix = buildSalonCodePrefix(salonName);
  const taken = new Set(Array.from(existingCodes, (code) => code.toUpperCase()));

  for (let sequence = 1; sequence <= MAX_CODE_SEQUENCE; sequence += 1) {
    const suffix = String(sequence).padStart(CODE_SEQUENCE_WIDTH, "0");
    const candidate = `${prefix}${suffix}`;

    if (!taken.has(candidate)) {
      return candidate;
    }
  }

  throw new Error(`No available salon code remains for prefix ${prefix}.`);
}

