"use server";

import bcrypt from "bcryptjs";
import { writeAudit } from "@/lib/audit";
import { confirmed, field } from "@/lib/form";
import { canDeleteUsers, canEditRoles, requireAdmin, requirePermission } from "@/lib/guards";
import { isLanguage } from "@/lib/languages";
import { enqueueReviewJob, processJob, processPendingJobs } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { done } from "@/lib/redirects";

const SYSTEM_ROLES = new Set(["ADMIN", "STAFF", "USER"]);

function integer(formData: FormData, key: string, fallback = 0) {
  const value = Number(field(formData, key));
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

function emailOk(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function createUserAction(formData: FormData) {
  const actor = await requirePermission("users.manage");
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");
  const roleId = canEditRoles(actor) ? field(formData, "roleId") : "";
  const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
  const assigned = roleId || userRole?.id || "";
  if (name.length < 2 || !emailOk(email) || password.length < 8 || !assigned) {
    done("/admin/users", "Name, email, an 8 character password, and a role are required.");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) done("/admin/users", "That email is already on the desk.");
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10), roleId: assigned, title: field(formData, "title") },
  });
  await writeAudit({ userId: actor.id, action: "user.create", entity: "User", entityId: user.id, meta: email });
  done("/admin/users", "User created.");
}

export async function updateUserAction(formData: FormData) {
  const actor = await requirePermission("users.manage");
  const id = field(formData, "id");
  const name = field(formData, "name");
  const title = field(formData, "title");
  const roleId = field(formData, "roleId");
  if (name.length < 2) done("/admin/users", "Name is required.");
  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) done("/admin/users", "User not found.");
  const data: { name: string; title: string; roleId?: string } = { name, title: title.slice(0, 80) };
  if (canEditRoles(actor) && roleId && roleId !== target.roleId) {
    const nextRole = await prisma.role.findUnique({ where: { id: roleId } });
    if (!nextRole) done("/admin/users", "Unknown role.");
    if (target.role.name === "ADMIN" && nextRole.name !== "ADMIN") {
      const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
      if (admins <= 1) done("/admin/users", "The last admin must keep the admin role.");
    }
    data.roleId = roleId;
  }
  await prisma.user.update({ where: { id }, data });
  await writeAudit({ userId: actor.id, action: "user.update", entity: "User", entityId: id });
  done("/admin/users", "User updated.");
}

export async function deleteUserAction(formData: FormData) {
  const actor = await requirePermission("users.manage");
  if (!canDeleteUsers(actor)) done("/forbidden", "Staff cannot delete users.");
  if (!confirmed(formData)) done("/admin/users", "Confirm the delete first.");
  const id = field(formData, "id");
  if (id === actor.id) done("/admin/users", "You cannot delete your own account.");
  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) done("/admin/users", "User not found.");
  if (target.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) done("/admin/users", "The last admin cannot be deleted.");
  }
  await prisma.user.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "user.delete", entity: "User", entityId: id, meta: target.email });
  done("/admin/users", "User deleted.");
}

export async function createRoleAction(formData: FormData) {
  const actor = await requireAdmin();
  const name = field(formData, "name").toUpperCase().replace(/[^A-Z0-9_]/g, "");
  const description = field(formData, "description");
  if (name.length < 2) done("/admin/roles", "Role name needs letters.");
  await prisma.role.create({ data: { name, description } });
  await writeAudit({ userId: actor.id, action: "role.create", entity: "Role", meta: name });
  done("/admin/roles", "Role created.");
}

export async function updateRoleAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = field(formData, "id");
  const description = field(formData, "description");
  const permissionIds = formData.getAll("permissionId").map(String).filter(Boolean);
  await prisma.role.update({ where: { id }, data: { description } });
  await prisma.rolePermission.deleteMany({ where: { roleId: id } });
  if (permissionIds.length > 0) {
    await prisma.rolePermission.createMany({ data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })) });
  }
  await writeAudit({ userId: actor.id, action: "role.update", entity: "Role", entityId: id });
  done("/admin/roles", "Role updated.");
}

export async function deleteRoleAction(formData: FormData) {
  const actor = await requireAdmin();
  if (!confirmed(formData)) done("/admin/roles", "Confirm the delete first.");
  const id = field(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) done("/admin/roles", "Role not found.");
  if (SYSTEM_ROLES.has(role.name)) done("/admin/roles", "System roles stay on the desk.");
  const holders = await prisma.user.count({ where: { roleId: id } });
  if (holders > 0) done("/admin/roles", "Move users off this role first.");
  await prisma.role.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "role.delete", entity: "Role", entityId: id, meta: role.name });
  done("/admin/roles", "Role deleted.");
}

export async function createPermissionAction(formData: FormData) {
  const actor = await requireAdmin();
  const code = field(formData, "code").toLowerCase().replace(/[^a-z0-9._]/g, "");
  const description = field(formData, "description");
  if (!code.includes(".")) done("/admin/permissions", "Use a code like reports.read.");
  await prisma.permission.create({ data: { code, description } });
  await writeAudit({ userId: actor.id, action: "permission.create", entity: "Permission", meta: code });
  done("/admin/permissions", "Permission created.");
}

export async function updatePermissionAction(formData: FormData) {
  const actor = await requireAdmin();
  const id = field(formData, "id");
  await prisma.permission.update({ where: { id }, data: { description: field(formData, "description") } });
  await writeAudit({ userId: actor.id, action: "permission.update", entity: "Permission", entityId: id });
  done("/admin/permissions", "Permission updated.");
}

export async function deletePermissionAction(formData: FormData) {
  const actor = await requireAdmin();
  if (!confirmed(formData)) done("/admin/permissions", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.permission.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "permission.delete", entity: "Permission", entityId: id });
  done("/admin/permissions", "Permission deleted.");
}

export async function createRepositoryAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const name = field(formData, "name");
  const language = field(formData, "language");
  const defaultBranch = field(formData, "defaultBranch") || "main";
  if (name.length < 2) done("/admin/repositories", "Repository name is required.");
  const row = await prisma.repository.create({
    data: { name, language, defaultBranch, description: field(formData, "description") },
  });
  await writeAudit({ userId: actor.id, action: "repository.create", entity: "Repository", entityId: row.id });
  done("/admin/repositories", "Repository created.", ["/reviews/new"]);
}

export async function updateRepositoryAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const id = field(formData, "id");
  await prisma.repository.update({
    where: { id },
    data: {
      name: field(formData, "name"),
      language: field(formData, "language"),
      defaultBranch: field(formData, "defaultBranch"),
      description: field(formData, "description"),
    },
  });
  await writeAudit({ userId: actor.id, action: "repository.update", entity: "Repository", entityId: id });
  done("/admin/repositories", "Repository updated.");
}

export async function deleteRepositoryAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  if (!confirmed(formData)) done("/admin/repositories", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.repository.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "repository.delete", entity: "Repository", entityId: id });
  done("/admin/repositories", "Repository deleted.");
}

export async function createReviewAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const title = field(formData, "title");
  const language = field(formData, "language");
  const sourceText = field(formData, "sourceText").replace(/\r\n/g, "\n");
  const userId = field(formData, "userId");
  if (title.length < 3 || !isLanguage(language) || sourceText.length < 1) {
    done("/admin/reviews", "Title, language, and source are required.");
  }
  const review = await prisma.review.create({
    data: {
      title,
      language,
      sourceText: sourceText.slice(0, 100_000),
      status: "queued",
      summary: "Waiting in the CODE_REVIEW queue.",
      userId,
      repositoryId: field(formData, "repositoryId") || null,
    },
  });
  await enqueueReviewJob(review.id);
  await writeAudit({ userId: actor.id, action: "review.create", entity: "Review", entityId: review.id, meta: title });
  done("/admin/reviews", "Review queued.", ["/admin/jobs", "/dashboard"]);
}

export async function updateReviewAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const id = field(formData, "id");
  const status = field(formData, "status");
  if (!["queued", "reviewed", "applied"].includes(status)) done("/admin/reviews", "Unknown status.");
  await prisma.review.update({
    where: { id },
    data: {
      title: field(formData, "title"),
      language: field(formData, "language"),
      status,
      summary: field(formData, "summary"),
    },
  });
  await writeAudit({ userId: actor.id, action: "review.update", entity: "Review", entityId: id });
  done("/admin/reviews", "Review updated.", [`/reviews/${id}`]);
}

export async function deleteReviewAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  if (!confirmed(formData)) done("/admin/reviews", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.review.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "review.delete", entity: "Review", entityId: id });
  done("/admin/reviews", "Review deleted.", ["/dashboard"]);
}

export async function createFindingAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const severity = field(formData, "severity");
  if (!["info", "warn", "error"].includes(severity)) done("/admin/findings", "Severity must be info, warn, or error.");
  const row = await prisma.finding.create({
    data: {
      reviewId: field(formData, "reviewId"),
      ruleCode: field(formData, "ruleCode"),
      severity,
      lineStart: Math.max(1, integer(formData, "lineStart", 1)),
      message: field(formData, "message"),
      suggestion: field(formData, "suggestion"),
    },
  });
  await writeAudit({ userId: actor.id, action: "finding.create", entity: "Finding", entityId: row.id });
  done("/admin/findings", "Finding added.");
}

export async function updateFindingAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const id = field(formData, "id");
  const severity = field(formData, "severity");
  if (!["info", "warn", "error"].includes(severity)) done("/admin/findings", "Severity must be info, warn, or error.");
  await prisma.finding.update({
    where: { id },
    data: {
      ruleCode: field(formData, "ruleCode"),
      severity,
      lineStart: Math.max(1, integer(formData, "lineStart", 1)),
      message: field(formData, "message"),
      suggestion: field(formData, "suggestion"),
    },
  });
  await writeAudit({ userId: actor.id, action: "finding.update", entity: "Finding", entityId: id });
  done("/admin/findings", "Finding updated.");
}

export async function deleteFindingAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  if (!confirmed(formData)) done("/admin/findings", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.finding.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "finding.delete", entity: "Finding", entityId: id });
  done("/admin/findings", "Finding deleted.");
}

export async function updatePatchAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  const id = field(formData, "id");
  const status = field(formData, "status");
  if (!["draft", "accepted", "rejected"].includes(status)) done("/admin/patches", "Unknown patch status.");
  const patch = await prisma.patch.update({
    where: { id },
    data: { diffText: field(formData, "diffText"), status },
    include: { review: true },
  });
  if (status === "accepted") {
    await prisma.review.update({ where: { id: patch.reviewId }, data: { status: "applied" } });
  }
  await writeAudit({ userId: actor.id, action: "patch.update", entity: "Patch", entityId: id, meta: status });
  done("/admin/patches", "Patch updated. Source text was not rewritten.");
}

export async function deletePatchAction(formData: FormData) {
  const actor = await requirePermission("admin.access");
  if (!confirmed(formData)) done("/admin/patches", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.patch.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "patch.delete", entity: "Patch", entityId: id });
  done("/admin/patches", "Patch deleted.");
}

export async function createNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  const row = await prisma.notification.create({
    data: { userId: field(formData, "userId"), title: field(formData, "title"), body: field(formData, "body") },
  });
  await writeAudit({ userId: actor.id, action: "notification.create", entity: "Notification", entityId: row.id });
  done("/admin/notifications", "Notification sent.", ["/notifications"]);
}

export async function updateNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  const id = field(formData, "id");
  await prisma.notification.update({
    where: { id },
    data: {
      title: field(formData, "title"),
      body: field(formData, "body"),
      read: formData.get("read") === "true",
    },
  });
  await writeAudit({ userId: actor.id, action: "notification.update", entity: "Notification", entityId: id });
  done("/admin/notifications", "Notification updated.");
}

export async function deleteNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  if (!confirmed(formData)) done("/admin/notifications", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "notification.delete", entity: "Notification", entityId: id });
  done("/admin/notifications", "Notification deleted.");
}

export async function createAuditAction(formData: FormData) {
  const actor = await requirePermission("audit.read");
  await writeAudit({
    userId: actor.id,
    action: field(formData, "action") || "note",
    entity: field(formData, "entity") || "Note",
    entityId: field(formData, "entityId"),
    meta: field(formData, "meta"),
  });
  done("/admin/audit", "Audit note recorded.");
}

export async function deleteAuditAction(formData: FormData) {
  const actor = await requirePermission("audit.read");
  if (!confirmed(formData)) done("/admin/audit", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.auditLog.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "audit.delete", entity: "AuditLog", entityId: id });
  done("/admin/audit", "Audit row deleted.");
}

export async function createMediaAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const url = field(formData, "url");
  if (!url.startsWith("/") && !url.startsWith("https://")) done("/admin/media", "URL must start with / or https://.");
  const row = await prisma.mediaAsset.create({
    data: {
      filename: field(formData, "filename"),
      mimeType: field(formData, "mimeType") || "image/svg+xml",
      url,
      alt: field(formData, "alt"),
      uploadedById: actor.id,
    },
  });
  await writeAudit({ userId: actor.id, action: "media.create", entity: "MediaAsset", entityId: row.id });
  done("/admin/media", "Media record created.", ["/about"]);
}

export async function updateMediaAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  await prisma.mediaAsset.update({
    where: { id },
    data: {
      filename: field(formData, "filename"),
      mimeType: field(formData, "mimeType"),
      url: field(formData, "url"),
      alt: field(formData, "alt"),
    },
  });
  await writeAudit({ userId: actor.id, action: "media.update", entity: "MediaAsset", entityId: id });
  done("/admin/media", "Media record updated.");
}

export async function deleteMediaAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) done("/admin/media", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  done("/admin/media", "Media record deleted.");
}

export async function saveSettingAction(formData: FormData) {
  const actor = await requirePermission("settings.manage");
  const key = field(formData, "key");
  const value = field(formData, "value");
  if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)) done("/admin/settings", "Setting keys are camelCase words.");
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  await writeAudit({ userId: actor.id, action: "settings.update", entity: "Setting", entityId: key, meta: value });
  done("/admin/settings", "Setting saved.", ["/admin", "/"]);
}

export async function deleteSettingAction(formData: FormData) {
  const actor = await requirePermission("settings.manage");
  if (!confirmed(formData)) done("/admin/settings", "Confirm the delete first.");
  const id = field(formData, "id");
  const row = await prisma.setting.findUnique({ where: { id } });
  if (row?.key === "rulesEnabled") done("/admin/settings", "Turn rules off with the switch. Keep the flag row.");
  await prisma.setting.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "settings.delete", entity: "Setting", entityId: id });
  done("/admin/settings", "Setting deleted.");
}

export async function toggleRulesAction() {
  const actor = await requirePermission("settings.manage");
  const current = await prisma.setting.findUnique({ where: { key: "rulesEnabled" } });
  const enabled = (current?.value ?? "true") !== "false";
  const next = enabled ? "false" : "true";
  await prisma.setting.upsert({
    where: { key: "rulesEnabled" },
    update: { value: next },
    create: { key: "rulesEnabled", value: next },
  });
  await writeAudit({ userId: actor.id, action: "settings.update", entity: "Setting", entityId: "rulesEnabled", meta: next });
  done("/admin/settings", next === "true" ? "Rules engine is on." : "Rules engine is off.", ["/admin"]);
}

export async function createBlogAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  const slug = field(formData, "slug").toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) done("/admin/blog", "Slug uses lowercase words and dashes.");
  const row = await prisma.blogPost.create({
    data: {
      slug,
      title: field(formData, "title"),
      excerpt: field(formData, "excerpt"),
      content: field(formData, "content"),
      authorName: field(formData, "authorName"),
      published: formData.get("published") === "true",
    },
  });
  await writeAudit({ userId: actor.id, action: "blog.create", entity: "BlogPost", entityId: row.id });
  done("/admin/blog", "Post saved.", ["/blog"]);
}

export async function updateBlogAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  const id = field(formData, "id");
  const slug = field(formData, "slug").toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) done("/admin/blog", "Slug uses lowercase words and dashes.");
  await prisma.blogPost.update({
    where: { id },
    data: {
      slug,
      title: field(formData, "title"),
      excerpt: field(formData, "excerpt"),
      content: field(formData, "content"),
      authorName: field(formData, "authorName"),
      published: formData.get("published") === "true",
    },
  });
  await writeAudit({ userId: actor.id, action: "blog.update", entity: "BlogPost", entityId: id });
  done("/admin/blog", "Post updated.", ["/blog"]);
}

export async function deleteBlogAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  if (!confirmed(formData)) done("/admin/blog", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  done("/admin/blog", "Post deleted.", ["/blog"]);
}

export async function createContactAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const row = await prisma.contactMessage.create({
    data: {
      name: field(formData, "name"),
      email: field(formData, "email"),
      subject: field(formData, "subject"),
      message: field(formData, "message"),
      status: field(formData, "status") || "new",
    },
  });
  await writeAudit({ userId: actor.id, action: "contact.create", entity: "ContactMessage", entityId: row.id });
  done("/admin/contacts", "Message recorded.");
}

export async function updateContactAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  const status = field(formData, "status");
  if (!["new", "read", "archived"].includes(status)) done("/admin/contacts", "Unknown status.");
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await writeAudit({ userId: actor.id, action: "contact.update", entity: "ContactMessage", entityId: id, meta: status });
  done("/admin/contacts", "Message updated.");
}

export async function deleteContactAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) done("/admin/contacts", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "contact.delete", entity: "ContactMessage", entityId: id });
  done("/admin/contacts", "Message deleted.");
}

export async function createTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const rating = Math.min(5, Math.max(1, integer(formData, "rating", 5)));
  const row = await prisma.testimonial.create({
    data: {
      author: field(formData, "author"),
      role: field(formData, "role"),
      company: field(formData, "company"),
      quote: field(formData, "quote"),
      rating,
    },
  });
  await writeAudit({ userId: actor.id, action: "testimonial.create", entity: "Testimonial", entityId: row.id });
  done("/admin/testimonials", "Quote saved.", ["/"]);
}

export async function updateTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  await prisma.testimonial.update({
    where: { id },
    data: {
      author: field(formData, "author"),
      role: field(formData, "role"),
      company: field(formData, "company"),
      quote: field(formData, "quote"),
      rating: Math.min(5, Math.max(1, integer(formData, "rating", 5))),
    },
  });
  await writeAudit({ userId: actor.id, action: "testimonial.update", entity: "Testimonial", entityId: id });
  done("/admin/testimonials", "Quote updated.", ["/"]);
}

export async function deleteTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) done("/admin/testimonials", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  done("/admin/testimonials", "Quote deleted.", ["/"]);
}

export async function createPlanAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const row = await prisma.pricingPlan.create({
    data: {
      name: field(formData, "name"),
      priceMonthly: Math.max(0, integer(formData, "priceMonthly")),
      description: field(formData, "description"),
      features: field(formData, "features"),
      highlighted: formData.get("highlighted") === "true",
      sortOrder: integer(formData, "sortOrder"),
    },
  });
  await writeAudit({ userId: actor.id, action: "plan.create", entity: "PricingPlan", entityId: row.id });
  done("/admin/pricing", "Plan saved.", ["/pricing"]);
}

export async function updatePlanAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  await prisma.pricingPlan.update({
    where: { id },
    data: {
      name: field(formData, "name"),
      priceMonthly: Math.max(0, integer(formData, "priceMonthly")),
      description: field(formData, "description"),
      features: field(formData, "features"),
      highlighted: formData.get("highlighted") === "true",
      sortOrder: integer(formData, "sortOrder"),
    },
  });
  await writeAudit({ userId: actor.id, action: "plan.update", entity: "PricingPlan", entityId: id });
  done("/admin/pricing", "Plan updated.", ["/pricing"]);
}

export async function deletePlanAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  if (!confirmed(formData)) done("/admin/pricing", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "plan.delete", entity: "PricingPlan", entityId: id });
  done("/admin/pricing", "Plan deleted.", ["/pricing"]);
}

export async function createJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  const reviewId = field(formData, "reviewId");
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) done("/admin/jobs", "Pick a review that exists.");
  const job = await enqueueReviewJob(reviewId);
  await writeAudit({ userId: actor.id, action: "job.create", entity: "Job", entityId: job.id, meta: reviewId });
  done("/admin/jobs", "CODE_REVIEW job queued.");
}

export async function retryJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  const id = field(formData, "id");
  await prisma.job.update({ where: { id }, data: { status: "pending", lastError: "" } });
  const result = await processJob(id);
  await writeAudit({ userId: actor.id, action: "job.retry", entity: "Job", entityId: id, meta: result.status });
  const detail = "error" in result && result.error ? result.error : result.status;
  done("/admin/jobs", result.status === "succeeded" ? "Job finished." : `Job ended as ${detail}.`, ["/admin", "/dashboard"]);
}

export async function deleteJobAction(formData: FormData) {
  const actor = await requirePermission("jobs.manage");
  if (!confirmed(formData)) done("/admin/jobs", "Confirm the delete first.");
  const id = field(formData, "id");
  await prisma.job.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "job.delete", entity: "Job", entityId: id });
  done("/admin/jobs", "Job deleted.");
}

export async function processJobsAction() {
  const actor = await requirePermission("jobs.manage");
  const results = await processPendingJobs(25);
  const failed = results.filter((result) => result.status === "failed").length;
  await writeAudit({
    userId: actor.id,
    action: "jobs.process",
    entity: "Job",
    meta: `${results.length} processed, ${failed} failed`,
  });
  done("/admin/jobs", `Processed ${results.length} pending jobs. Failed: ${failed}.`, ["/admin", "/dashboard"]);
}
