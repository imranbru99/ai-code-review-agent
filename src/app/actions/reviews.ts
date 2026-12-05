"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notifyUser, writeAudit } from "@/lib/audit";
import { field } from "@/lib/form";
import { can, requireUser } from "@/lib/guards";
import { enqueueReviewJob, findOpenReviewJob, processJob } from "@/lib/jobs";
import { isLanguage } from "@/lib/languages";
import { prisma } from "@/lib/prisma";
import { done } from "@/lib/redirects";

async function loadOwnedReview(id: string, userId: string, roleName: string) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return null;
  if (review.userId !== userId && roleName === "USER") return "forbidden" as const;
  return review;
}

export async function createReview(formData: FormData) {
  const user = await requireUser();
  if (!can(user, "reviews.create")) redirect("/forbidden");
  const title = field(formData, "title");
  const language = field(formData, "language");
  const sourceText = field(formData, "sourceText").replace(/\r\n/g, "\n");
  const repositoryId = field(formData, "repositoryId");
  if (title.length < 3 || title.length > 140 || !isLanguage(language) || sourceText.length < 1 || sourceText.length > 100_000) {
    redirect(`/reviews/new?error=${encodeURIComponent("Give the review a title and a snippet under 100,000 characters.")}`);
  }
  if (repositoryId) {
    const repository = await prisma.repository.findUnique({ where: { id: repositoryId } });
    if (!repository) redirect("/reviews/new?error=That repository is not on the desk.");
  }
  const review = await prisma.review.create({
    data: {
      title,
      language,
      sourceText,
      status: "queued",
      summary: "Waiting in the CODE_REVIEW queue.",
      userId: user.id,
      repositoryId: repositoryId || null,
    },
  });
  await enqueueReviewJob(review.id);
  await writeAudit({ userId: user.id, action: "review.create", entity: "Review", entityId: review.id, meta: title });
  await notifyUser(user.id, "Review queued", `${title} is waiting for the rule runner.`);
  revalidatePath("/dashboard");
  revalidatePath("/reviews");
  revalidatePath("/admin/jobs");
  redirect(`/reviews/${review.id}?notice=${encodeURIComponent("Queued. Run the review when you want findings.")}`);
}

export async function runReview(formData: FormData) {
  const user = await requireUser();
  const reviewId = field(formData, "reviewId");
  const review = await loadOwnedReview(reviewId, user.id, user.role.name);
  if (!review) redirect("/reviews");
  if (review === "forbidden") redirect("/forbidden");
  const existing = await findOpenReviewJob(reviewId);
  if (existing?.status === "failed") {
    await prisma.job.update({ where: { id: existing.id }, data: { status: "pending", lastError: "" } });
  }
  const job = existing ?? (await enqueueReviewJob(reviewId));
  const result = await processJob(job.id);
  revalidatePath(`/reviews/${reviewId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  const detail = "error" in result && result.error ? result.error : result.status;
  const notice = result.status === "succeeded" ? "Review finished." : `Review did not finish: ${detail}`;
  redirect(`/reviews/${reviewId}?notice=${encodeURIComponent(notice)}`);
}

export async function decidePatch(formData: FormData) {
  const user = await requireUser();
  if (!can(user, "patches.decide") && user.role.name === "USER") redirect("/forbidden");
  const patchId = field(formData, "patchId");
  const decision = field(formData, "decision");
  if (decision !== "accepted" && decision !== "rejected") redirect("/reviews");
  const patch = await prisma.patch.findUnique({ where: { id: patchId }, include: { review: true } });
  if (!patch) redirect("/reviews");
  if (patch.review.userId !== user.id && user.role.name === "USER") redirect("/forbidden");
  if (patch.status !== "draft") {
    done(`/reviews/${patch.reviewId}`, "That patch is already decided.");
  }
  await prisma.patch.update({ where: { id: patch.id }, data: { status: decision } });
  if (decision === "accepted") {
    await prisma.review.update({ where: { id: patch.reviewId }, data: { status: "applied" } });
  }
  await writeAudit({
    userId: user.id,
    action: decision === "accepted" ? "patch.accept" : "patch.reject",
    entity: "Patch",
    entityId: patch.id,
    meta: "Status only. Source was not rewritten and nothing was executed.",
  });
  await notifyUser(
    patch.review.userId,
    decision === "accepted" ? "Patch accepted" : "Patch rejected",
    `${patch.review.title} is ${decision}. The snippet was left unchanged.`,
  );
  done(`/reviews/${patch.reviewId}`, decision === "accepted" ? "Patch accepted. The snippet was not changed." : "Patch rejected.", [
    "/dashboard",
  ]);
}
