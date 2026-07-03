import type { Prisma } from "@prisma/client";

type AuditClient = {
  auditLog: {
    create: (args: Prisma.AuditLogCreateArgs) => Promise<unknown>;
  };
};

type AuditTarget = {
  type: string;
  id: string;
};

type AuditActor = {
  type: "BusinessAccount" | "CustomerAccount" | "System";
  id?: string;
};

type CreateAuditLogInput = {
  actorId?: string;
  actor?: AuditActor;
  action: string;
  target?: AuditTarget;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ipAddress?: string;
  metadata?: Prisma.InputJsonValue;
};

export async function createAuditLog(client: AuditClient, input: CreateAuditLogInput) {
  const actorType = input.actor?.type ?? (input.actorId ? "BusinessAccount" : undefined);
  const actorId =
    input.actor?.type === "BusinessAccount" ? input.actor.id : (input.actorId ?? undefined);

  return client.auditLog.create({
    data: {
      actorId,
      actorType,
      action: input.action,
      targetType: input.target?.type,
      targetId: input.target?.id,
      before: input.before,
      after: input.after,
      ipAddress: input.ipAddress,
      metadata: input.metadata
    }
  });
}
