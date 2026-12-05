import type { Metadata } from "next";
import { ReviewComposer } from "@/components/review-composer";
import { Banner, PageIntro } from "@/components/ui";
import { getSetting } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "New review" };

export default async function NewReviewPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const query = await searchParams;
  const [repositories, rulesEnabled] = await Promise.all([
    prisma.repository.findMany({ orderBy: { name: "asc" } }),
    getSetting("rulesEnabled", "true"),
  ]);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <PageIntro
        eyebrow="New review"
        title="Paste a snippet."
        lede="Queuing writes a review and a CODE_REVIEW job. Run the job from the review page, the admin desk, or npm run jobs. The runner does not execute the code."
      />
      <Banner error={query.error} notice={query.notice} />
      {rulesEnabled === "false" ? (
        <p className="border border-warn/40 bg-warn/10 px-3 py-2 text-sm" role="status">
          The rules engine is off. The job will still complete, without findings, until an admin turns rulesEnabled back on.
        </p>
      ) : null}
      <ReviewComposer repositories={repositories} />
    </div>
  );
}
