-- CreateEnum
CREATE TYPE "BusinessRole" AS ENUM ('OWNER', 'MANAGER', 'RECEPTIONIST', 'TECHNICIAN', 'ACCOUNTANT');

-- CreateEnum
CREATE TYPE "BusinessAccountStatus" AS ENUM ('CREATED', 'ACTIVE', 'LOCKED');

-- CreateEnum
CREATE TYPE "BusinessAuthMethod" AS ENUM ('EMAIL', 'GOOGLE', 'APPLE');

-- CreateEnum
CREATE TYPE "CustomerAccountType" AS ENUM ('FULL', 'ANONYMOUS');

-- CreateEnum
CREATE TYPE "RoleTemplate" AS ENUM ('FULL_MANAGER', 'OPERATIONS_MANAGER', 'CUSTOM');

-- CreateEnum
CREATE TYPE "AuthTokenType" AS ENUM ('PASSWORD_RESET', 'TEMP_LOGIN', 'EMAIL_VERIFICATION', 'PORTABLE_PROFILE_OTP');

-- CreateTable
CREATE TABLE "Salon" (
    "id" UUID NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "address" VARCHAR(200),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Salon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Location" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "address" VARCHAR(200) NOT NULL,
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'America/Los_Angeles',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessAccount" (
    "id" UUID NOT NULL,
    "salonId" UUID NOT NULL,
    "username" VARCHAR(50),
    "email" VARCHAR(255),
    "phone" VARCHAR(20),
    "name" VARCHAR(100) NOT NULL,
    "role" "BusinessRole" NOT NULL,
    "status" "BusinessAccountStatus" NOT NULL DEFAULT 'CREATED',
    "passwordHash" VARCHAR(255) NOT NULL,
    "passwordChanged" BOOLEAN NOT NULL DEFAULT false,
    "authMethod" "BusinessAuthMethod",
    "managerTemplate" "RoleTemplate",
    "lockedAt" TIMESTAMP(3),
    "lockedById" UUID,
    "biometricEnabled" BOOLEAN NOT NULL DEFAULT false,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffPermission" (
    "id" UUID NOT NULL,
    "staffId" UUID NOT NULL,
    "permission" VARCHAR(50) NOT NULL,
    "granted" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffPermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerAccount" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255),
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "avatarUrl" VARCHAR(500),
    "dateOfBirth" DATE,
    "type" "CustomerAccountType" NOT NULL DEFAULT 'FULL',
    "passwordHash" VARCHAR(255),
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "faceVector" BYTEA,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "targetType" VARCHAR(50) NOT NULL,
    "targetId" UUID NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "ipAddress" VARCHAR(45),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" UUID NOT NULL,
    "businessAccountId" UUID,
    "customerAccountId" UUID,
    "sessionTokenHash" VARCHAR(255) NOT NULL,
    "deviceInfo" VARCHAR(255),
    "userAgent" VARCHAR(500),
    "ipAddress" VARCHAR(45),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthToken" (
    "id" UUID NOT NULL,
    "type" "AuthTokenType" NOT NULL,
    "tokenHash" VARCHAR(255) NOT NULL,
    "fallbackCodeHash" VARCHAR(255),
    "businessAccountId" UUID,
    "customerAccountId" UUID,
    "createdByBusinessAccountId" UUID,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Salon_code_key" ON "Salon"("code");

-- CreateIndex
CREATE INDEX "Salon_name_idx" ON "Salon"("name");

-- CreateIndex
CREATE INDEX "Location_salonId_idx" ON "Location"("salonId");

-- CreateIndex
CREATE UNIQUE INDEX "Location_salonId_name_key" ON "Location"("salonId", "name");

-- CreateIndex
CREATE INDEX "BusinessAccount_email_idx" ON "BusinessAccount"("email");

-- CreateIndex
CREATE INDEX "BusinessAccount_salonId_role_idx" ON "BusinessAccount"("salonId", "role");

-- CreateIndex
CREATE INDEX "BusinessAccount_status_idx" ON "BusinessAccount"("status");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessAccount_salonId_username_key" ON "BusinessAccount"("salonId", "username");

-- CreateIndex
CREATE INDEX "StaffPermission_updatedById_idx" ON "StaffPermission"("updatedById");

-- CreateIndex
CREATE UNIQUE INDEX "StaffPermission_staffId_permission_key" ON "StaffPermission"("staffId", "permission");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerAccount_email_key" ON "CustomerAccount"("email");

-- CreateIndex
CREATE INDEX "CustomerAccount_type_idx" ON "CustomerAccount"("type");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_targetType_targetId_createdAt_idx" ON "AuditLog"("targetType", "targetId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_sessionTokenHash_key" ON "AuthSession"("sessionTokenHash");

-- CreateIndex
CREATE INDEX "AuthSession_businessAccountId_idx" ON "AuthSession"("businessAccountId");

-- CreateIndex
CREATE INDEX "AuthSession_customerAccountId_idx" ON "AuthSession"("customerAccountId");

-- CreateIndex
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");

-- CreateIndex
CREATE INDEX "AuthSession_revokedAt_idx" ON "AuthSession"("revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AuthToken_tokenHash_key" ON "AuthToken"("tokenHash");

-- CreateIndex
CREATE INDEX "AuthToken_businessAccountId_idx" ON "AuthToken"("businessAccountId");

-- CreateIndex
CREATE INDEX "AuthToken_customerAccountId_idx" ON "AuthToken"("customerAccountId");

-- CreateIndex
CREATE INDEX "AuthToken_createdByBusinessAccountId_idx" ON "AuthToken"("createdByBusinessAccountId");

-- CreateIndex
CREATE INDEX "AuthToken_type_expiresAt_idx" ON "AuthToken"("type", "expiresAt");

-- CreateIndex
CREATE INDEX "AuthToken_usedAt_idx" ON "AuthToken"("usedAt");

-- BusinessRule
CREATE UNIQUE INDEX "BusinessAccount_owner_email_active_key"
ON "BusinessAccount"(LOWER("email"))
WHERE "role" = 'OWNER'
  AND "status" <> 'LOCKED'
  AND "email" IS NOT NULL;

-- BusinessRule
ALTER TABLE "BusinessAccount"
ADD CONSTRAINT "BusinessAccount_owner_staff_login_check"
CHECK (
    (
        "role" = 'OWNER'
        AND "email" IS NOT NULL
        AND "username" IS NULL
        AND "authMethod" IS NOT NULL
    )
    OR
    (
        "role" <> 'OWNER'
        AND "username" IS NOT NULL
        AND "phone" IS NOT NULL
        AND "authMethod" IS NULL
    )
);

-- BusinessRule
ALTER TABLE "BusinessAccount"
ADD CONSTRAINT "BusinessAccount_manager_template_check"
CHECK (
    (
        "role" = 'MANAGER'
        AND "managerTemplate" IS NOT NULL
    )
    OR
    (
        "role" <> 'MANAGER'
        AND "managerTemplate" IS NULL
    )
);

-- BusinessRule
ALTER TABLE "CustomerAccount"
ADD CONSTRAINT "CustomerAccount_type_email_check"
CHECK (
    (
        "type" = 'FULL'
        AND "email" IS NOT NULL
    )
    OR
    (
        "type" = 'ANONYMOUS'
        AND "email" IS NULL
    )
);

-- BusinessRule
ALTER TABLE "AuthSession"
ADD CONSTRAINT "AuthSession_exactly_one_account_check"
CHECK (
    (("businessAccountId" IS NOT NULL)::int + ("customerAccountId" IS NOT NULL)::int) = 1
);

-- BusinessRule
ALTER TABLE "AuthToken"
ADD CONSTRAINT "AuthToken_exactly_one_account_check"
CHECK (
    (("businessAccountId" IS NOT NULL)::int + ("customerAccountId" IS NOT NULL)::int) = 1
);

-- BusinessRule
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'AuditLog records are immutable';
END;
$$ LANGUAGE plpgsql;

-- BusinessRule
CREATE TRIGGER "AuditLog_prevent_update"
BEFORE UPDATE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- BusinessRule
CREATE TRIGGER "AuditLog_prevent_delete"
BEFORE DELETE ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessAccount" ADD CONSTRAINT "BusinessAccount_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessAccount" ADD CONSTRAINT "BusinessAccount_lockedById_fkey" FOREIGN KEY ("lockedById") REFERENCES "BusinessAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffPermission" ADD CONSTRAINT "StaffPermission_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "BusinessAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffPermission" ADD CONSTRAINT "StaffPermission_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "BusinessAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "BusinessAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthToken" ADD CONSTRAINT "AuthToken_businessAccountId_fkey" FOREIGN KEY ("businessAccountId") REFERENCES "BusinessAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthToken" ADD CONSTRAINT "AuthToken_customerAccountId_fkey" FOREIGN KEY ("customerAccountId") REFERENCES "CustomerAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthToken" ADD CONSTRAINT "AuthToken_createdByBusinessAccountId_fkey" FOREIGN KEY ("createdByBusinessAccountId") REFERENCES "BusinessAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
