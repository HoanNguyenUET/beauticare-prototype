import bcrypt from "bcrypt";

export const PASSWORD_HASH_COST = 12;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, PASSWORD_HASH_COST);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

