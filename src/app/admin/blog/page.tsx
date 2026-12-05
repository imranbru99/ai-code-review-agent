import { createBlogAction, deleteBlogAction, updateBlogAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function BlogAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Blog" title="Desk notes" lede="Unpublished posts stay off the public blog and the sitemap." />
      <Banner notice={query.notice} />
      <form action={createBlogAction} className="panel grid gap-3 p-4">
        <Field label="Slug" name="slug" required />
        <Field label="Title" name="title" required />
        <Field label="Author" name="authorName" required />
        <TextArea label="Excerpt" name="excerpt" required rows={2} />
        <TextArea label="Content" name="content" required rows={8} hint="Separate paragraphs with a blank line. Start a line with ## for a heading." />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" value="true" defaultChecked /> Published</label>
        <SubmitButton className={buttonClass}>Save post</SubmitButton>
      </form>
      {posts.map((post) => (
        <div key={post.id} className="panel space-y-3 p-4">
          <Badge value={post.published ? "reviewed" : "draft"} />
          <form action={updateBlogAction} className="grid gap-3">
            <input type="hidden" name="id" value={post.id} />
            <Field label="Slug" name="slug" id={`${post.id}-slug`} required defaultValue={post.slug} />
            <Field label="Title" name="title" id={`${post.id}-title`} required defaultValue={post.title} />
            <Field label="Author" name="authorName" id={`${post.id}-author`} required defaultValue={post.authorName} />
            <TextArea label="Excerpt" name="excerpt" id={`${post.id}-excerpt`} required defaultValue={post.excerpt} rows={2} />
            <TextArea label="Content" name="content" id={`${post.id}-content`} required defaultValue={post.content} rows={8} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="published" value="true" defaultChecked={post.published} /> Published
            </label>
            <SubmitButton className={buttonClass}>Update post</SubmitButton>
          </form>
          <DeleteForm action={deleteBlogAction} id={post.id} />
        </div>
      ))}
    </div>
  );
}
