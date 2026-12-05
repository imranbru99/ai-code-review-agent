import Link from "next/link";
import { createFindingAction, deleteFindingAction, updateFindingAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default async function FindingsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const [findings, reviews] = await Promise.all([
    prisma.finding.findMany({ orderBy: { createdAt: "desc" }, include: { review: true }, take: 80 }),
    prisma.review.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageIntro eyebrow="Findings" title="Finding rows" lede="The rule runner writes these. You can also add a manual note." />
        <Link href="/admin/findings/export" className={buttonSecondaryClass}>Export CSV</Link>
      </div>
      <Banner notice={query.notice} />
      <form action={createFindingAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <SelectField label="Review" name="reviewId" required>
          {reviews.map((review) => <option key={review.id} value={review.id}>{review.title}</option>)}
        </SelectField>
        <Field label="Rule code" name="ruleCode" required defaultValue="MANUAL_NOTE" />
        <SelectField label="Severity" name="severity" defaultValue="info">
          <option value="info">info</option>
          <option value="warn">warn</option>
          <option value="error">error</option>
        </SelectField>
        <Field label="Line" name="lineStart" type="number" required defaultValue="1" />
        <TextArea label="Message" name="message" required rows={2} />
        <TextArea label="Suggestion" name="suggestion" required rows={2} />
        <SubmitButton className={buttonClass}>Add finding</SubmitButton>
      </form>
      {findings.map((finding) => (
        <div key={finding.id} className="panel space-y-3 p-4">
          <p className="text-sm text-muted">{finding.review.title}</p>
          <form action={updateFindingAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={finding.id} />
            <Field label="Rule code" name="ruleCode" id={`${finding.id}-code`} required defaultValue={finding.ruleCode} />
            <SelectField label="Severity" name="severity" id={`${finding.id}-severity`} defaultValue={finding.severity}>
              <option value="info">info</option>
              <option value="warn">warn</option>
              <option value="error">error</option>
            </SelectField>
            <Field label="Line" name="lineStart" id={`${finding.id}-line`} type="number" required defaultValue={String(finding.lineStart)} />
            <div className="flex items-center"><Badge value={finding.severity} /></div>
            <TextArea label="Message" name="message" id={`${finding.id}-message`} required defaultValue={finding.message} rows={2} />
            <TextArea label="Suggestion" name="suggestion" id={`${finding.id}-suggestion`} required defaultValue={finding.suggestion} rows={2} />
            <SubmitButton className={buttonClass}>Save finding</SubmitButton>
          </form>
          <DeleteForm action={deleteFindingAction} id={finding.id} />
        </div>
      ))}
    </div>
  );
}
