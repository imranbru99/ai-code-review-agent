import type { Metadata } from "next";
import Link from "next/link";
import { processJobsAction } from "@/app/admin/actions";
import { BarChart } from "@/components/bar-chart";
import { SubmitButton } from "@/components/submit-button";
import { Banner, PageIntro } from "@/components/ui";
import { getSetting } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminHomePage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const [severityRows, languageRows, pending, rulesEnabled] = await Promise.all([
    prisma.finding.groupBy({ by: ["severity"], _count: { _all: true } }),
    prisma.review.groupBy({ by: ["language"], _count: { _all: true } }),
    prisma.job.count({ where: { status: "pending" } }),
    getSetting("rulesEnabled", "true"),
  ]);
  const severity = ["error", "warn", "info"].map((label) => ({
    label,
    value: severityRows.find((row) => row.severity === label)?._count._all ?? 0,
  }));
  const languages = languageRows.map((row) => ({ label: row.language, value: row._count._all }));
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Admin" title="Desk overview" lede="Findings by severity and reviews by language. Process the queue here or from Jobs." />
      <Banner notice={query.notice} />
      <p className="text-sm">
        Rules engine is <strong>{rulesEnabled === "false" ? "off" : "on"}</strong>. Pending jobs: {pending}.{" "}
        <Link href="/admin/settings" className="underline underline-offset-4">Edit settings</Link>
      </p>
      <form action={processJobsAction}>
        <SubmitButton className={buttonClass} pendingLabel="Processing">Process pending jobs</SubmitButton>
      </form>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="Findings by severity" items={severity} />
        <BarChart title="Reviews by language" items={languages} />
      </div>
    </div>
  );
}
