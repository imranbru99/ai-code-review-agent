import { createRepositoryAction, deleteRepositoryAction, updateRepositoryAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { LANGUAGES } from "@/lib/languages";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function RepositoriesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const repositories = await prisma.repository.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { reviews: true } } } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Repositories" title="Repository catalog" lede="Reviews can point at a name, language, and default branch. The desk does not clone git remotes." />
      <Banner notice={query.notice} />
      <form action={createRepositoryAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Language" name="language" required defaultValue="TypeScript" />
        <Field label="Default branch" name="defaultBranch" required defaultValue="main" />
        <TextArea label="Description" name="description" rows={2} />
        <SubmitButton className={buttonClass}>Create repository</SubmitButton>
      </form>
      {repositories.map((repository) => (
        <div key={repository.id} className="panel space-y-3 p-4">
          <p className="text-sm text-muted">{repository._count.reviews} reviews</p>
          <form action={updateRepositoryAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={repository.id} />
            <Field label="Name" name="name" id={`${repository.id}-name`} required defaultValue={repository.name} />
            <Field label="Language" name="language" id={`${repository.id}-language`} required defaultValue={repository.language} />
            <Field label="Default branch" name="defaultBranch" id={`${repository.id}-branch`} required defaultValue={repository.defaultBranch} />
            <TextArea label="Description" name="description" id={`${repository.id}-description`} defaultValue={repository.description} rows={2} />
            <SubmitButton className={buttonClass}>Save repository</SubmitButton>
          </form>
          <DeleteForm action={deleteRepositoryAction} id={repository.id} />
          <p className="text-xs text-muted">Known languages for reviews: {LANGUAGES.map(([, label]) => label).join(", ")}.</p>
        </div>
      ))}
    </div>
  );
}
