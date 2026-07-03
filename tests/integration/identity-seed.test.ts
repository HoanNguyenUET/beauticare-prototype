import { afterAll, describe, expect, it } from "vitest";
import { BusinessRole, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

describe("identity database seed smoke", () => {
  it("allows the same email in BusinessAccount and CustomerAccount", async () => {
    const owner = await prisma.businessAccount.findFirst({
      where: {
        role: BusinessRole.OWNER,
        email: "owner@luxurynails.example"
      },
      select: {
        email: true
      }
    });

    const customer = await prisma.customerAccount.findUnique({
      where: {
        email: "owner@luxurynails.example"
      },
      select: {
        email: true
      }
    });

    expect(owner?.email).toBe("owner@luxurynails.example");
    expect(customer?.email).toBe("owner@luxurynails.example");
  });

  it("seeds one account for each required Business App role", async () => {
    const accounts = await prisma.businessAccount.findMany({
      where: {
        salon: {
          code: "LN001"
        }
      },
      select: {
        role: true,
        username: true,
        phone: true
      }
    });

    expect(new Set(accounts.map((account) => account.role))).toEqual(
      new Set([
        BusinessRole.OWNER,
        BusinessRole.MANAGER,
        BusinessRole.RECEPTIONIST,
        BusinessRole.TECHNICIAN,
        BusinessRole.ACCOUNTANT
      ])
    );

    for (const account of accounts.filter((item) => item.role !== BusinessRole.OWNER)) {
      expect(account.username?.startsWith("LN001_")).toBe(true);
      expect(account.phone).toBeTruthy();
    }
  });

  it("can query salon, location, business accounts, and customer accounts", async () => {
    const salon = await prisma.salon.findUnique({
      where: {
        code: "LN001"
      },
      include: {
        locations: true,
        businessAccounts: true
      }
    });

    const customerCount = await prisma.customerAccount.count();

    expect(salon?.locations).toHaveLength(1);
    expect(salon?.businessAccounts.length).toBeGreaterThanOrEqual(5);
    expect(customerCount).toBeGreaterThanOrEqual(1);
  });

  it("does not create a PlatformAccount or shared User table", async () => {
    const forbiddenTables = await prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('PlatformAccount', 'User', 'user')
    `;

    expect(forbiddenTables).toEqual([]);
  });
});

