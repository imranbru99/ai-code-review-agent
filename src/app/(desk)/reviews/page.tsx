import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const user = await requireUser();
  const reviews = await prisma.review.findMany({
    where: user.role.name === "USER" ? { userId: user.id } : {},
    orderBy: { updatedAt: "desc" },
    include: { repository: true, _count: { select: { findings: true, patches: true } } },
  });
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageIntro eyebrow="Reviews" title="Snippet queue" lede="Queued reviews wait for the rule runner. Reviewed reviews have findings. Applied reviews have an accepted patch." />
        <Link href="/reviews/new" className={buttonClass}>New review</Link>
      </div>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 pr-3">Title</th>
              <th className="py-2 pr-3">Repository</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Findings</th>
              <th className="py-2">Updated</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => (
              <tr key={review.id} className="border-b border-line">
                <td className="py-2 pr-3"><Link href={`/reviews/${review.id}`} className="font-semibold underline underline-offset-4">{review.title}</Link></td>
                <td className="py-2 pr-3">{review.repository?.name ?? "—"}</td>
                <td className="py-2 pr-3"><Badge value={review.status} /></td>
                <td className="py-2 pr-3">{review._count.findings}</td>
                <td className="py-2">{formatWhen(review.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {reviews.length === 0 ? <p className="mt-4 text-sm text-muted">No reviews on this desk yet.</p> : null}
      </div>
    </div>
  );
}
