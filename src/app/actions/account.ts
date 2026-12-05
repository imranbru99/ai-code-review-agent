"use server";

import bcrypt from "bcryptjs";
import { writeAudit } from "@/lib/audit";
import { field } from "@/lib/form";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { done } from "@/lib/redirects";

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const name = field(formData, "name");
  const title = field(formData, "title");
  const bio = field(formData, "bio");
  if (name.length < 2 || name.length > 80) done("/profile", "Name must be 2 to 80 characters.");
  await prisma.user.update({
    where: { id: user.id },
    data: { name, title: title.slice(0, 80), bio: bio.slice(0, 500) },
  });
  await writeAudit({ userId: user.id, action: "profile.update", entity: "User", entityId: user.id });
  done("/profile", "Profile saved.");
}

export async function updateSettings(formData: FormData) {
  const user = await requireUser();
  const notifyOnReview = formData.getAll("notifyOnReview").map(String).includes("true");
  await prisma.user.update({ where: { id: user.id }, data: { notifyOnReview } });
  await writeAudit({
    userId: user.id,
    action: "settings.update",
    entity: "User",
    entityId: user.id,
    meta: notifyOnReview ? "notify on" : "notify off",
  });
  done("/settings", "Settings saved.");
}

export async function changePassword(formData: FormData) {
  const user = await requireUser();
  const current = field(formData, "current");
  const next = field(formData, "next");
  const confirm = field(formData, "confirm");
  const matches = await bcrypt.compare(current, user.passwordHash);
  if (!matches) done("/settings", "Current password is wrong.");
  if (next.length < 8 || next !== confirm) done("/settings", "New password must be at least 8 characters and match the confirmation.");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  await writeAudit({ userId: user.id, action: "password.change", entity: "User", entityId: user.id });
  done("/settings", "Password updated.");
}

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const id = field(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
  done("/notifications", "Marked as read.", ["/dashboard"]);
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  done("/notifications", "All notifications marked read.", ["/dashboard"]);
}
