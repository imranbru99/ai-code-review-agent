import { createMediaAction, deleteMediaAction, updateMediaAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Media" title="Brand files" lede="Records point at files under public, such as /brand/mark.svg. The about page lists them." />
      <Banner notice={query.notice} />
      <form action={createMediaAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Filename" name="filename" required />
        <Field label="MIME type" name="mimeType" required defaultValue="image/svg+xml" />
        <Field label="URL" name="url" required defaultValue="/brand/mark.svg" />
        <Field label="Alt text" name="alt" required />
        <SubmitButton className={buttonClass}>Save media</SubmitButton>
      </form>
      {assets.map((asset) => (
        <div key={asset.id} className="panel space-y-3 p-4">
          <a href={asset.url} className="text-sm underline underline-offset-4">{asset.url}</a>
          <form action={updateMediaAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={asset.id} />
            <Field label="Filename" name="filename" id={`${asset.id}-filename`} required defaultValue={asset.filename} />
            <Field label="MIME type" name="mimeType" id={`${asset.id}-mime`} required defaultValue={asset.mimeType} />
            <Field label="URL" name="url" id={`${asset.id}-url`} required defaultValue={asset.url} />
            <Field label="Alt text" name="alt" id={`${asset.id}-alt`} required defaultValue={asset.alt} />
            <SubmitButton className={buttonClass}>Update media</SubmitButton>
          </form>
          <DeleteForm action={deleteMediaAction} id={asset.id} />
        </div>
      ))}
    </div>
  );
}
