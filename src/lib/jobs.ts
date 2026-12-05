import { notifyUser, writeAudit } from "./audit";
import { prisma } from "./prisma";
import { reviewSource } from "./rules";

export async function getSetting(key: string, fallback: string) {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function enqueueReviewJob(reviewId: string) {
  return prisma.job.create({
    data: {
      type: "CODE_REVIEW",
      payload: JSON.stringify({ reviewId }),
      status: "pending",
    },
  });
}

async function runReviewJob(reviewId: string) {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw new Error("Review not found");

  const rulesEnabled = (await getSetting("rulesEnabled", "true")) !== "false";
  const threshold = Number(await getSetting("longFunctionLines", "30"));
  const accepted = await prisma.patch.findFirst({ where: { reviewId, status: "accepted" } });

  if (!rulesEnabled) {
    await prisma.finding.deleteMany({ where: { reviewId } });
    if (!accepted) {
      await prisma.patch.deleteMany({ where: { reviewId, status: "draft" } });
      await prisma.patch.create({
        data: {
          reviewId,
          status: "draft",
          diffText: "# Rules engine disabled (rulesEnabled=false).\n# No patch generated.\n",
        },
      });
    }
    const summary =
      "Rules engine is disabled (rulesEnabled=false). No findings were written. The queue job still completed so a future model can take this seat.";
    await prisma.review.update({
      where: { id: reviewId },
      data: { status: accepted ? "applied" : "reviewed", summary },
    });
    await notifyUser(review.userId, "Review finished", `${review.title} was marked reviewed while the rules engine is off.`);
    return;
  }

  const result = reviewSource(review.sourceText, review.language, { longFunctionLines: threshold });
  await prisma.finding.deleteMany({ where: { reviewId } });
  if (result.findings.length > 0) {
    await prisma.finding.createMany({
      data: result.findings.map((finding) => ({
        reviewId,
        ruleCode: finding.ruleCode,
        severity: finding.severity,
        lineStart: finding.lineStart,
        message: finding.message,
        suggestion: finding.suggestion,
      })),
    });
  }
  if (!accepted) {
    await prisma.patch.deleteMany({ where: { reviewId, status: "draft" } });
    await prisma.patch.create({
      data: { reviewId, status: "draft", diffText: result.diffText },
    });
  }
  await prisma.review.update({
    where: { id: reviewId },
    data: {
      status: accepted ? "applied" : "reviewed",
      summary: result.summary,
    },
  });
  await notifyUser(review.userId, "Review finished", `${review.title}: ${result.summary}`);
  await writeAudit({
    userId: review.userId,
    action: "review.run",
    entity: "Review",
    entityId: reviewId,
    meta: result.summary,
  });
}

export async function processJob(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return { id: jobId, status: "missing" as const };
  if (job.status === "running") return { id: jobId, status: "running" as const };

  await prisma.job.update({
    where: { id: jobId },
    data: { status: "running", attempts: { increment: 1 }, lastError: "" },
  });

  try {
    if (job.type !== "CODE_REVIEW") throw new Error(`Unknown job type ${job.type}`);
    const payload = JSON.parse(job.payload) as { reviewId?: string };
    if (!payload.reviewId) throw new Error("Job payload is missing reviewId");
    await runReviewJob(payload.reviewId);
    await prisma.job.update({ where: { id: jobId }, data: { status: "succeeded", lastError: "" } });
    return { id: jobId, status: "succeeded" as const };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "failed", lastError: message.slice(0, 500) },
    });
    return { id: jobId, status: "failed" as const, error: message };
  }
}

export async function processPendingJobs(limit = 25) {
  const pending = await prisma.job.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const results = [];
  for (const job of pending) {
    results.push(await processJob(job.id));
  }
  return results;
}

export async function findOpenReviewJob(reviewId: string) {
  const jobs = await prisma.job.findMany({
    where: { type: "CODE_REVIEW", status: { in: ["pending", "failed", "running"] } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    jobs.find((job) => {
      try {
        return (JSON.parse(job.payload) as { reviewId?: string }).reviewId === reviewId;
      } catch {
        return false;
      }
    }) ?? null
  );
}
