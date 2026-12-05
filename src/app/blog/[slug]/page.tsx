import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RichText } from "@/components/rich-text";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await prisma.blogPost.findUnique({ where: { slug } });
    if (!post || !post.published) return { title: "Note" };
    return { title: post.title, description: post.excerpt };
  } catch {
    return { title: "Note" };
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } }).catch(() => null);
  if (!post || !post.published) notFound();
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-wide text-muted">{formatWhen(post.publishedAt)} · {post.authorName}</p>
      <h1 className="mt-3 font-serif text-5xl leading-tight">{post.title}</h1>
      <p className="mt-4 text-lg text-muted">{post.excerpt}</p>
      <RichText text={post.content} />
    </article>
  );
}
