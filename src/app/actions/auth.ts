"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { clearSessionCookie, getSession, setSessionCookie } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { field, safeNextPath } from "@/lib/form";
import { prisma } from "@/lib/prisma";

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function login(formData: FormData) {
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");
  const nextPath = safeNextPath(field(formData, "next") || "/dashboard");
  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !matches) {
    redirect(`/login?error=${encodeURIComponent("Email or password is wrong.")}&next=${encodeURIComponent(nextPath)}`);
  }
  await setSessionCookie({ sub: user.id, email: user.email, role: user.role.name, name: user.name });
  await writeAudit({ userId: user.id, action: "user.login", entity: "User", entityId: user.id });
  redirect(nextPath);
}

export async function register(formData: FormData) {
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");
  const confirm = field(formData, "confirm");
  if (name.length < 2 || !emailOk(email)) {
    redirect(`/register?error=${encodeURIComponent("Enter a name and a valid email.")}`);
  }
  if (password.length < 8 || password !== confirm) {
    redirect(`/register?error=${encodeURIComponent("Use a password of at least 8 characters, entered twice.")}`);
  }
  const role = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!role) redirect(`/register?error=${encodeURIComponent("The desk is not seeded yet.")}`);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect(`/register?error=${encodeURIComponent("That email already has an account.")}`);
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, roleId: role.id },
  });
  await setSessionCookie({ sub: user.id, email: user.email, role: "USER", name: user.name });
  await writeAudit({ userId: user.id, action: "user.register", entity: "User", entityId: user.id });
  redirect("/dashboard");
}

export async function logout() {
  const session = await getSession();
  if (session) {
    await writeAudit({ userId: session.sub, action: "user.logout", entity: "User", entityId: session.sub });
  }
  await clearSessionCookie();
  redirect("/");
}
