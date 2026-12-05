import { prisma } from "./prisma";

export async function writeAudit(input: {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  meta?: string;
}) {
  await prisma.auditLog.create({
    data: {
      userId: input.userId || null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? "",
      meta: (input.meta ?? "").slice(0, 500),
    },
  });
}

export async function notifyUser(userId: string, title: string, body: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.notifyOnReview) return;
  await prisma.notification.create({
    data: { userId, title, body },
  });
}
