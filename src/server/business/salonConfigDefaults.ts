import { TipPolicyType, type Prisma } from "@prisma/client";
import {
  defaultBusinessHours,
  defaultMembershipTiers
} from "../../domain/salonConfig/validation";

type SalonConfigDefaultClient = Pick<
  Prisma.TransactionClient,
  "bookingPolicy" | "businessHour" | "commissionDefaultPolicy" | "membershipTier" | "tipPolicy"
>;

export async function ensureSalonConfigDefaults(
  client: SalonConfigDefaultClient,
  input: {
    salonId: string;
    locationIds: readonly string[];
  }
) {
  await client.bookingPolicy.upsert({
    where: { salonId: input.salonId },
    update: {},
    create: {
      salonId: input.salonId,
      bufferMinutes: 5,
      maxAdvanceDays: 30,
      cancellationWindowMinutes: 1440,
      noShowThresholdCount: 3,
      noShowFeeCents: 0,
      slotIntervalMinutes: 15
    }
  });

  await client.tipPolicy.upsert({
    where: { salonId: input.salonId },
    update: {},
    create: {
      salonId: input.salonId,
      type: TipPolicyType.TECH_100
    }
  });

  await client.commissionDefaultPolicy.upsert({
    where: { salonId: input.salonId },
    update: {},
    create: {
      salonId: input.salonId,
      rateBps: 0,
      note: "Placeholder cho Prompt 17. Chưa dùng để tính hoa hồng trong Prompt 8."
    }
  });

  for (const tier of defaultMembershipTiers) {
    await client.membershipTier.upsert({
      where: {
        salonId_name: {
          salonId: input.salonId,
          name: tier.name
        }
      },
      update: {},
      create: {
        salonId: input.salonId,
        ...tier
      }
    });
  }

  for (const locationId of input.locationIds) {
    for (const day of defaultBusinessHours()) {
      await client.businessHour.upsert({
        where: {
          locationId_dayOfWeek_sortOrder: {
            locationId,
            dayOfWeek: day.dayOfWeek,
            sortOrder: 0
          }
        },
        update: {},
        create: {
          locationId,
          dayOfWeek: day.dayOfWeek,
          isClosed: day.isClosed,
          startMinutes: day.ranges[0]?.startMinutes ?? null,
          endMinutes: day.ranges[0]?.endMinutes ?? null,
          sortOrder: 0
        }
      });
    }
  }
}
