import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes from the Codewarden desk on deterministic review and unread diffs.",
};

export default async function BlogPage() {
  let posts: Awaited<ReturnType<typeof prisma.blogPost.findMany>> = [];
  try {
    posts = await prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
  } catch {
    posts = [];
  }
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Desk notes" title="Writing from the review desk." lede="Two essays ship with the seed. Drafts stay in admin until they are published." />
      <div className="mt-10 space-y-6">
        {posts.length === 0 ? <p className="text-sm text-muted">No published notes yet.</p> : null}
        {posts.map((post) => (
          <article key={post.id} className="panel p-5">
            <p className="text-xs uppercase tracking-wide text-muted">{formatWhen(post.publishedAt)} · {post.authorName}</p>
            <h2 className="mt-2 font-serif text-3xl"><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
