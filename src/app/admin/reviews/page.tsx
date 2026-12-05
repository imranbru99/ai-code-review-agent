import Link from "next/link";
import { createReviewAction, deleteReviewAction, updateReviewAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { LANGUAGES } from "@/lib/languages";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const [reviews, users, repositories] = await Promise.all([
    prisma.review.findMany({ orderBy: { updatedAt: "desc" }, include: { user: true }, take: 50 }),
    prisma.user.findMany({ orderBy: { email: "asc" } }),
    prisma.repository.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Reviews" title="All reviews" lede="Creating a review here also enqueues a CODE_REVIEW job." />
      <Banner notice={query.notice} />
      <form action={createReviewAction} className="panel grid gap-3 p-4">
        <Field label="Title" name="title" required />
        <SelectField label="Owner" name="userId" required>
          {users.map((user) => <option key={user.id} value={user.id}>{user.email}</option>)}
        </SelectField>
        <SelectField label="Language" name="language" defaultValue="typescript">
          {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </SelectField>
        <SelectField label="Repository" name="repositoryId" defaultValue="">
          <option value="">None</option>
          {repositories.map((repository) => <option key={repository.id} value={repository.id}>{repository.name}</option>)}
        </SelectField>
        <TextArea label="Source" name="sourceText" required rows={6} />
        <SubmitButton className={buttonClass}>Queue review</SubmitButton>
      </form>
      {reviews.map((review) => (
        <div key={review.id} className="panel space-y-3 p-4">
          <p className="text-sm"><Link href={`/reviews/${review.id}`} className="underline underline-offset-4">{review.title}</Link> · {review.user.email}</p>
          <form action={updateReviewAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={review.id} />
            <Field label="Title" name="title" id={`${review.id}-title`} required defaultValue={review.title} />
            <SelectField label="Language" name="language" id={`${review.id}-language`} defaultValue={review.language}>
              {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </SelectField>
            <SelectField label="Status" name="status" id={`${review.id}-status`} defaultValue={review.status}>
              <option value="queued">queued</option>
              <option value="reviewed">reviewed</option>
              <option value="applied">applied</option>
            </SelectField>
            <TextArea label="Summary" name="summary" id={`${review.id}-summary`} defaultValue={review.summary} rows={2} />
            <div className="flex items-center gap-2"><Badge value={review.status} /><SubmitButton className={buttonClass}>Save review</SubmitButton></div>
          </form>
          <DeleteForm action={deleteReviewAction} id={review.id} />
        </div>
      ))}
    </div>
  );
}
