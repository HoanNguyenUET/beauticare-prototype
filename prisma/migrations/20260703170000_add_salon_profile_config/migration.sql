-- CreateEnum
CREATE TYPE "DayOfWeek" AS ENUM ('MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN');

-- CreateEnum
CREATE TYPE "TipPolicyType" AS ENUM ('TECH_100', 'SPLIT', 'CUSTOM');

-- CreateEnum
CREATE TYPE "MembershipTierCondition" AS ENUM ('TOTAL_SPEND_CENTS', 'TOTAL_VISITS');

-- AlterTable
ALTER TABLE "Salon"
ADD COLUMN "description" VARCHAR(500),
ADD COLUMN "logoUrl" VARCHAR(500),
ADD COLUMN "coverImageUrl" VARCHAR(500),
ADD COLUMN "socialLinks" JSONB;

-- AlterTable
ALTER TABLE "Location"
ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "taxRateBps" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "taxName" VARCHAR(80) NOT NULL DEFAULT 'Sales Tax';

-- CreateTable
CREATE TABLE "BusinessHour" (
    "id" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "startMinutes" INTEGER,
    "endMinutes" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessHour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingPolicy" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 5,
    "maxAdvanceDays" INTEGER NOT NULL DEFAULT 30,
    "cancellationWindowMinutes" INTEGER NOT NULL DEFAULT 1440,
    "noShowThresholdCount" INTEGER NOT NULL DEFAULT 3,
    "noShowFeeCents" INTEGER NOT NULL DEFAULT 0,
    "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 15,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TipPolicy" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "type" "TipPolicyType" NOT NULL DEFAULT 'TECH_100',
    "techPercentage" INTEGER,
    "customDescription" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TipPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommissionDefaultPolicy" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "rateBps" INTEGER NOT NULL DEFAULT 0,
    "effectiveDate" DATE,
    "note" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommissionDefaultPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembershipTier" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "benefits" VARCHAR(500) NOT NULL,
    "conditionType" "MembershipTierCondition" NOT NULL DEFAULT 'TOTAL_SPEND_CENTS',
    "spendThresholdCents" INTEGER NOT NULL DEFAULT 0,
    "visitThreshold" INTEGER,
    "sortOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MembershipTier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Location_salonId_isActive_idx" ON "Location"("salonId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessHour_locationId_dayOfWeek_sortOrder_key" ON "BusinessHour"("locationId", "dayOfWeek", "sortOrder");

-- CreateIndex
CREATE INDEX "BusinessHour_locationId_dayOfWeek_idx" ON "BusinessHour"("locationId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "BookingPolicy_salonId_key" ON "BookingPolicy"("salonId");

-- CreateIndex
CREATE UNIQUE INDEX "TipPolicy_salonId_key" ON "TipPolicy"("salonId");

-- CreateIndex
CREATE UNIQUE INDEX "CommissionDefaultPolicy_salonId_key" ON "CommissionDefaultPolicy"("salonId");

-- CreateIndex
CREATE UNIQUE INDEX "MembershipTier_salonId_name_key" ON "MembershipTier"("salonId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "MembershipTier_salonId_sortOrder_key" ON "MembershipTier"("salonId", "sortOrder");

-- CreateIndex
CREATE INDEX "MembershipTier_salonId_isActive_idx" ON "MembershipTier"("salonId", "isActive");

-- AddForeignKey
ALTER TABLE "BusinessHour" ADD CONSTRAINT "BusinessHour_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingPolicy" ADD CONSTRAINT "BookingPolicy_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TipPolicy" ADD CONSTRAINT "TipPolicy_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommissionDefaultPolicy" ADD CONSTRAINT "CommissionDefaultPolicy_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipTier" ADD CONSTRAINT "MembershipTier_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- BusinessRule
ALTER TABLE "Location"
ADD CONSTRAINT "Location_tax_rate_bps_check"
CHECK ("taxRateBps" >= 0 AND "taxRateBps" <= 10000);

-- BusinessRule
ALTER TABLE "BusinessHour"
ADD CONSTRAINT "BusinessHour_minutes_check"
CHECK (
    (
        "isClosed" = true
        AND "startMinutes" IS NULL
        AND "endMinutes" IS NULL
    )
    OR
    (
        "isClosed" = false
        AND "startMinutes" IS NOT NULL
        AND "endMinutes" IS NOT NULL
        AND "startMinutes" >= 0
        AND "endMinutes" <= 1440
        AND "startMinutes" < "endMinutes"
    )
);

-- BusinessRule
ALTER TABLE "BookingPolicy"
ADD CONSTRAINT "BookingPolicy_values_check"
CHECK (
    "bufferMinutes" >= 1
    AND "maxAdvanceDays" >= 1
    AND "cancellationWindowMinutes" >= 0
    AND "noShowThresholdCount" >= 0
    AND "noShowFeeCents" >= 0
    AND "slotIntervalMinutes" >= 5
);

-- BusinessRule
ALTER TABLE "TipPolicy"
ADD CONSTRAINT "TipPolicy_values_check"
CHECK (
    (
        "type" = 'TECH_100'
        AND "techPercentage" IS NULL
        AND "customDescription" IS NULL
    )
    OR
    (
        "type" = 'SPLIT'
        AND "techPercentage" IS NOT NULL
        AND "techPercentage" >= 0
        AND "techPercentage" <= 100
    )
    OR
    (
        "type" = 'CUSTOM'
        AND "customDescription" IS NOT NULL
    )
);

-- BusinessRule
ALTER TABLE "CommissionDefaultPolicy"
ADD CONSTRAINT "CommissionDefaultPolicy_rate_bps_check"
CHECK ("rateBps" >= 0 AND "rateBps" <= 10000);

-- BusinessRule
ALTER TABLE "MembershipTier"
ADD CONSTRAINT "MembershipTier_values_check"
CHECK (
    "spendThresholdCents" >= 0
    AND ("visitThreshold" IS NULL OR "visitThreshold" >= 0)
);
