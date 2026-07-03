import {
  BusinessAccountStatus,
  BusinessAuthMethod,
  BusinessRole,
  CustomerAccountType,
  Prisma,
  PrismaClient,
  RoleTemplate
} from "@prisma/client";
import bcrypt from "bcrypt";
import { generateSalonCode } from "../src/domain/identity/salonCode";
import { generateStaffUsername } from "../src/domain/identity/staffUsername";
import { createAuditLog } from "../src/server/audit/createAuditLog";
import { ensureSalonConfigDefaults } from "../src/server/business/salonConfigDefaults";

const prisma = new PrismaClient();

const PASSWORD_COST = 12;
const DEV_PASSWORD = "BeautyCare123!";

const seedIds = {
  salon: "11111111-1111-4111-8111-111111111111",
  location: "22222222-2222-4222-8222-222222222222",
  owner: "33333333-3333-4333-8333-333333333333",
  manager: "44444444-4444-4444-8444-444444444444",
  receptionist: "55555555-5555-4555-8555-555555555555",
  technician: "66666666-6666-4666-8666-666666666666",
  accountant: "77777777-7777-4777-8777-777777777777",
  customer: "88888888-8888-4888-8888-888888888888"
};

const salonCode = generateSalonCode("Luxury Nails", []);

const staffUsernames = {
  manager: generateStaffUsername(salonCode, "Mai", []),
  receptionist: generateStaffUsername(salonCode, "Lan", ["LN001_mai"]),
  technician: generateStaffUsername(salonCode, "Tuan", ["LN001_mai", "LN001_lan"]),
  accountant: generateStaffUsername(salonCode, "An", ["LN001_mai", "LN001_lan", "LN001_tuan"])
};

async function createAuditLogOnce(input: {
  actorId: string;
  action: string;
  target: {
    type: string;
    id: string;
  };
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
}) {
  const existingLog = await prisma.auditLog.findFirst({
    where: {
      action: input.action,
      targetType: input.target.type,
      targetId: input.target.id
    },
    select: { id: true }
  });

  if (existingLog) {
    return;
  }

  await createAuditLog(prisma, input);
}

async function main() {
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, PASSWORD_COST);

  const salon = await prisma.salon.upsert({
    where: { code: salonCode },
    update: {
      name: "Luxury Nails",
      phone: "7145551234",
      address: "123 Bolsa Ave, Westminster, CA 92683",
      metadata: {
        seed: true,
        note: "Salon mẫu cho môi trường local"
      }
    },
    create: {
      id: seedIds.salon,
      code: salonCode,
      name: "Luxury Nails",
      phone: "7145551234",
      address: "123 Bolsa Ave, Westminster, CA 92683",
      metadata: {
        seed: true,
        note: "Salon mẫu cho môi trường local"
      }
    }
  });

  const location = await prisma.location.upsert({
    where: { id: seedIds.location },
    update: {
      salonId: salon.id,
      name: "Luxury Nails - Bolsa",
      phone: "7145551234",
      address: "123 Bolsa Ave, Westminster, CA 92683",
      timezone: "America/Los_Angeles",
      isPrimary: true,
      isActive: true,
      taxRateBps: 875,
      taxName: "Sales Tax"
    },
    create: {
      id: seedIds.location,
      salonId: salon.id,
      name: "Luxury Nails - Bolsa",
      phone: "7145551234",
      address: "123 Bolsa Ave, Westminster, CA 92683",
      timezone: "America/Los_Angeles",
      isPrimary: true,
      isActive: true,
      taxRateBps: 875,
      taxName: "Sales Tax"
    }
  });

  await ensureSalonConfigDefaults(prisma, {
    salonId: salon.id,
    locationIds: [location.id]
  });

  const owner = await prisma.businessAccount.upsert({
    where: { id: seedIds.owner },
    update: {
      salonId: salon.id,
      email: "owner@luxurynails.example",
      phone: "7145551000",
      name: "Nguyen Owner",
      role: BusinessRole.OWNER,
      status: BusinessAccountStatus.ACTIVE,
      passwordHash,
      passwordChanged: true,
      authMethod: BusinessAuthMethod.EMAIL,
      emailVerified: true
    },
    create: {
      id: seedIds.owner,
      salonId: salon.id,
      email: "owner@luxurynails.example",
      phone: "7145551000",
      name: "Nguyen Owner",
      role: BusinessRole.OWNER,
      status: BusinessAccountStatus.ACTIVE,
      passwordHash,
      passwordChanged: true,
      authMethod: BusinessAuthMethod.EMAIL,
      emailVerified: true
    }
  });

  const businessAccounts = [
    {
      id: seedIds.manager,
      username: staffUsernames.manager,
      email: "mai.manager@luxurynails.example",
      phone: "7145552001",
      name: "Mai",
      role: BusinessRole.MANAGER,
      managerTemplate: RoleTemplate.FULL_MANAGER
    },
    {
      id: seedIds.receptionist,
      username: staffUsernames.receptionist,
      email: "lan.receptionist@luxurynails.example",
      phone: "7145552002",
      name: "Lan",
      role: BusinessRole.RECEPTIONIST,
      managerTemplate: null
    },
    {
      id: seedIds.technician,
      username: staffUsernames.technician,
      email: "tuan.tech@luxurynails.example",
      phone: "7145552003",
      name: "Tuan",
      role: BusinessRole.TECHNICIAN,
      managerTemplate: null
    },
    {
      id: seedIds.accountant,
      username: staffUsernames.accountant,
      email: "an.accountant@luxurynails.example",
      phone: "7145552004",
      name: "An",
      role: BusinessRole.ACCOUNTANT,
      managerTemplate: null
    }
  ];

  for (const account of businessAccounts) {
    await prisma.businessAccount.upsert({
      where: { id: account.id },
      update: {
        salonId: salon.id,
        username: account.username,
        email: account.email,
        phone: account.phone,
        name: account.name,
        role: account.role,
        status: BusinessAccountStatus.CREATED,
        passwordHash,
        passwordChanged: false,
        authMethod: null,
        managerTemplate: account.managerTemplate
      },
      create: {
        id: account.id,
        salonId: salon.id,
        username: account.username,
        email: account.email,
        phone: account.phone,
        name: account.name,
        role: account.role,
        status: BusinessAccountStatus.CREATED,
        passwordHash,
        passwordChanged: false,
        authMethod: null,
        managerTemplate: account.managerTemplate
      }
    });
  }

  const managerPermissions = [
    "staff.create",
    "staff.delete",
    "staff.reset_password",
    "salon.config"
  ];

  for (const permission of managerPermissions) {
    await prisma.staffPermission.upsert({
      where: {
        staffId_permission: {
          staffId: seedIds.manager,
          permission
        }
      },
      update: {
        granted: true,
        updatedById: owner.id
      },
      create: {
        staffId: seedIds.manager,
        permission,
        granted: true,
        updatedById: owner.id
      }
    });
  }

  const customer = await prisma.customerAccount.upsert({
    where: { id: seedIds.customer },
    update: {
      email: owner.email,
      name: "Khach Hang Mau",
      phone: "7145553000",
      type: CustomerAccountType.FULL,
      passwordHash,
      emailVerified: true,
      metadata: {
        seed: true,
        emailOverlapWithBusinessOwner: true
      }
    },
    create: {
      id: seedIds.customer,
      email: owner.email,
      name: "Khach Hang Mau",
      phone: "7145553000",
      type: CustomerAccountType.FULL,
      passwordHash,
      emailVerified: true,
      metadata: {
        seed: true,
        emailOverlapWithBusinessOwner: true
      }
    }
  });

  await createAuditLogOnce({
    actorId: owner.id,
    action: "SALON_CREATED",
    target: { type: "Salon", id: salon.id },
    after: {
      code: salon.code,
      name: salon.name
    }
  });

  await createAuditLogOnce({
    actorId: owner.id,
    action: "LOCATION_CREATED",
    target: { type: "Location", id: location.id },
    after: {
      name: location.name,
      salonCode: salon.code
    }
  });

  for (const account of businessAccounts) {
    await createAuditLogOnce({
      actorId: owner.id,
      action: "STAFF_CREATED",
      target: { type: "BusinessAccount", id: account.id },
      after: {
        username: account.username,
        role: account.role,
        status: BusinessAccountStatus.CREATED
      }
    });
  }

  await createAuditLogOnce({
    actorId: owner.id,
    action: "CUSTOMER_SEED_CREATED",
    target: { type: "CustomerAccount", id: customer.id },
    after: {
      email: customer.email,
      type: customer.type,
      emailOverlapWithBusinessOwner: true
    }
  });

  console.log("Beauty Care seed complete.");
  console.log(`Salon: ${salon.name} (${salon.code})`);
  console.log(`Owner: owner@luxurynails.example / ${DEV_PASSWORD}`);
  console.log(`Manager: ${staffUsernames.manager} / ${DEV_PASSWORD}`);
  console.log(`Receptionist: ${staffUsernames.receptionist} / ${DEV_PASSWORD}`);
  console.log(`Technician: ${staffUsernames.technician} / ${DEV_PASSWORD}`);
  console.log(`Accountant: ${staffUsernames.accountant} / ${DEV_PASSWORD}`);
  console.log(`Customer: owner@luxurynails.example / ${DEV_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
