import { deletePatchAction, updatePatchAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro, SelectField, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function PatchesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const patches = await prisma.patch.findMany({ orderBy: { createdAt: "desc" }, include: { review: true }, take: 40 });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Patches" title="Draft diffs" lede="Editing a patch changes the stored text. It does not apply the diff to the snippet." />
      <Banner notice={query.notice} />
      {patches.length === 0 ? <p className="text-sm text-muted">No patches yet. Run a review to write one.</p> : null}
      {patches.map((patch) => (
        <div key={patch.id} className="panel space-y-3 p-4">
          <p className="text-sm">{patch.review.title}</p>
          <form action={updatePatchAction} className="space-y-3">
            <input type="hidden" name="id" value={patch.id} />
            <SelectField label="Status" name="status" id={`${patch.id}-status`} defaultValue={patch.status}>
              <option value="draft">draft</option>
              <option value="accepted">accepted</option>
              <option value="rejected">rejected</option>
            </SelectField>
            <TextArea label="Diff" name="diffText" id={`${patch.id}-diff`} required defaultValue={patch.diffText} rows={8} />
            <div className="flex items-center gap-2"><Badge value={patch.status} /><SubmitButton className={buttonClass}>Save patch</SubmitButton></div>
          </form>
          <DeleteForm action={deletePatchAction} id={patch.id} />
        </div>
      ))}
    </div>
  );
}
