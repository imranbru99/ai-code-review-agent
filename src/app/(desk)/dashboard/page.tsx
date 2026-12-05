import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const scope = user.role.name === "USER" ? { userId: user.id } : {};
  const [openReviews, errorFindings, acceptedPatches, recent, unread] = await Promise.all([
    prisma.review.count({ where: { ...scope, status: { in: ["queued", "reviewed"] } } }),
    prisma.finding.count({ where: { severity: "error", review: scope } }),
    prisma.patch.count({ where: { status: "accepted", review: scope } }),
    prisma.review.findMany({
      where: scope,
      orderBy: { updatedAt: "desc" },
      take: 8,
      include: { _count: { select: { findings: true } } },
    }),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  const scopeLabel = user.role.name === "USER" ? "Your reviews" : "Whole desk";
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageIntro eyebrow={scopeLabel} title={`Hello, ${user.name}.`} lede="Open reviews are queued or reviewed. Applied reviews have an accepted patch and stay out of the open count." />
        <Link href="/reviews/new" className={buttonClass}>New review</Link>
      </div>
      <section className="grid gap-4 md:grid-cols-3" aria-label="Desk counts">
        {[
          ["Open reviews", openReviews],
          ["Error findings", errorFindings],
          ["Accepted patches", acceptedPatches],
        ].map(([label, value]) => (
          <article key={String(label)} className="panel p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 font-serif text-4xl">{value}</p>
          </article>
        ))}
      </section>
      <p className="text-sm text-muted">
        {unread === 0 ? "No unread notifications." : <Link href="/notifications" className="underline underline-offset-4">{unread} unread notification{unread === 1 ? "" : "s"}</Link>}
      </p>
      <section>
        <h2 className="font-serif text-3xl">Recent reviews</h2>
        {recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reviews yet. Queue one from New review.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Language</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Findings</th>
                  <th className="py-2">Updated</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((review) => (
                  <tr key={review.id} className="border-b border-line">
                    <td className="py-2 pr-3"><Link href={`/reviews/${review.id}`} className="font-semibold underline underline-offset-4">{review.title}</Link></td>
                    <td className="py-2 pr-3">{review.language}</td>
                    <td className="py-2 pr-3"><Badge value={review.status} /></td>
                    <td className="py-2 pr-3">{review._count.findings}</td>
                    <td className="py-2">{formatWhen(review.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
