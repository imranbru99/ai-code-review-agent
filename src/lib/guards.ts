import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { getSession } from "./auth";
import { prisma } from "./prisma";

export type AuthUser = Prisma.UserGetPayload<{
  include: {
    role: {
      include: {
        permissions: { include: { permission: true } };
      };
    };
  };
}>;

export function can(user: AuthUser, code: string) {
  if (user.role.name === "ADMIN") return true;
  return user.role.permissions.some((link) => link.permission.code === code);
}

export function canDeleteUsers(user: AuthUser) {
  return user.role.name === "ADMIN";
}

export function canEditRoles(user: AuthUser) {
  return user.role.name === "ADMIN";
}

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: {
      role: {
        include: { permissions: { include: { permission: true } } },
      },
    },
  });
  if (!user) redirect("/login");
  return user;
}

export async function requireStaff() {
  const user = await requireUser();
  if (user.role.name !== "ADMIN" && user.role.name !== "STAFF") redirect("/forbidden");
  if (user.role.name === "STAFF" && !can(user, "admin.access")) redirect("/forbidden");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!canEditRoles(user)) redirect("/forbidden");
  return user;
}

export async function requirePermission(code: string) {
  const user = await requireStaff();
  if (!can(user, code)) redirect("/forbidden");
  return user;
}
