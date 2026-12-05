import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { decidePatch, runReview } from "@/app/actions/reviews";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro } from "@/components/ui";
import { requireUser } from "@/lib/guards";
import { getSetting } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Review" };

export default async function ReviewDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const user = await requireUser();
  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      repository: true,
      findings: { orderBy: { lineStart: "asc" } },
      patches: { orderBy: { createdAt: "desc" } },
      user: { select: { name: true, email: true } },
    },
  });
  if (!review) notFound();
  if (review.userId !== user.id && user.role.name === "USER") redirect("/forbidden");
  const [rulesEnabled, jobs] = await Promise.all([
    getSetting("rulesEnabled", "true"),
    prisma.job.findMany({ where: { type: "CODE_REVIEW" }, orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  const related = jobs.filter((job) => {
    try {
      return (JSON.parse(job.payload) as { reviewId?: string }).reviewId === review.id;
    } catch {
      return false;
    }
  });
  const lines = review.sourceText.split("\n");
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10">
      <PageIntro eyebrow={review.language} title={review.title} lede={review.summary || "No summary yet."} />
      <Banner notice={query.notice} error={query.error} />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Badge value={review.status} />
        <span>{review.repository ? review.repository.name : "No repository"}</span>
        <span className="text-muted">Owner {review.user.name}</span>
        <Link href="/reviews" className="underline underline-offset-4">All reviews</Link>
      </div>
      {rulesEnabled === "false" ? (
        <p className="border border-warn/40 bg-warn/10 px-3 py-2 text-sm" role="status">Rules engine is off. A run will not write findings.</p>
      ) : null}
      <form action={runReview}>
        <input type="hidden" name="reviewId" value={review.id} />
        <SubmitButton className={buttonClass} pendingLabel="Running">Run review</SubmitButton>
      </form>
      {related[0] ? (
        <p className="text-sm text-muted">Latest job {related[0].id.slice(0, 8)} is {related[0].status}{related[0].lastError ? `: ${related[0].lastError}` : ""}.</p>
      ) : null}
      <section>
        <h2 className="font-serif text-3xl">Snippet</h2>
        <div className="panel mt-3 max-h-[32rem] overflow-auto p-3 font-mono text-xs leading-6">
          {lines.map((line, index) => (
            <div id={`L${index + 1}`} key={`${review.id}-${index}`} className="grid grid-cols-[3rem_1fr] gap-3">
              <span className="text-muted">{index + 1}</span>
              <span className="whitespace-pre-wrap">{line || " "}</span>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-serif text-3xl">Findings</h2>
        {review.findings.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No findings yet. Run the review to write them.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-3">Line</th>
                  <th className="py-2 pr-3">Rule</th>
                  <th className="py-2 pr-3">Severity</th>
                  <th className="py-2 pr-3">Message</th>
                  <th className="py-2">Suggestion</th>
                </tr>
              </thead>
              <tbody>
                {review.findings.map((finding) => (
                  <tr key={finding.id} className="border-b border-line align-top">
                    <td className="py-2 pr-3"><a href={`#L${finding.lineStart}`}>{finding.lineStart}</a></td>
                    <td className="py-2 pr-3 font-mono text-xs">{finding.ruleCode}</td>
                    <td className="py-2 pr-3"><Badge value={finding.severity} /></td>
                    <td className="py-2 pr-3">{finding.message}</td>
                    <td className="py-2">{finding.suggestion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="font-serif text-3xl">Suggested patch</h2>
        <p className="text-sm text-muted">Accepting or rejecting changes the patch status only. Codewarden does not rewrite the snippet and does not run it.</p>
        {review.patches.length === 0 ? <p className="text-sm text-muted">No patch yet.</p> : null}
        {review.patches.map((patch) => (
          <article key={patch.id} className="panel p-4">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <Badge value={patch.status} />
              {patch.status === "draft" ? (
                <form action={decidePatch} className="flex flex-wrap gap-2">
                  <input type="hidden" name="patchId" value={patch.id} />
                  <SubmitButton name="decision" value="accepted" className={buttonClass} pendingLabel="Saving">Accept patch</SubmitButton>
                  <SubmitButton name="decision" value="rejected" className={buttonSecondaryClass} pendingLabel="Saving">Reject patch</SubmitButton>
                </form>
              ) : null}
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-6">{patch.diffText}</pre>
          </article>
        ))}
      </section>
    </div>
  );
}
