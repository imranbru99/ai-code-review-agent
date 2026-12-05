import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "About",
  description: "Why Codewarden keeps a deterministic pass in front of any future model.",
};

export default async function AboutPage() {
  let assets: { id: string; alt: string; url: string; mimeType: string }[] = [];
  try {
    assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "asc" } });
  } catch {
    assets = [];
  }
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro
        eyebrow="About the desk"
        title="A review seat that stays boring on purpose."
        lede="Codewarden is for developers who want a written record of the easy defects, leads who want that record shared, and admins who want the queue and the audit trail."
      />
      <div className="prose-desk mt-8">
        <p>
          Most review comments are the same seven notes: a secret in a string, a console.log that survived a debug session, an any that shut the checker up, a catch that ate the error, a TODO nobody owns, a function that grew past a page, and a value used before anyone asked if it was null.
        </p>
        <p>
          The desk flags those with a rule runner. The suggested fix is a unified diff stored as text. Accepting it changes a status field. It does not rewrite the snippet and it does not execute it.
        </p>
        <h2>Who sits where</h2>
        <ul>
          <li>Developers paste code, run the review, and accept or reject the draft.</li>
          <li>Leads open the admin desk, watch the queue, and export findings. They cannot edit roles or delete users.</li>
          <li>Admins own roles, permissions, and user removal.</li>
        </ul>
        <h2>The seam for a later model</h2>
        <p>
          Every new review enqueues a CODE_REVIEW job. Today the worker is the rule runner. A future model can claim the same job and return the same finding and patch shapes. No paid API is wired in, and the rulesEnabled setting can stop the current runner without deleting the queue.
        </p>
      </div>
      {assets.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-serif text-3xl">Brand kit</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {assets.map((asset) => (
              <li key={asset.id}>
                <a href={asset.url} className="font-semibold underline underline-offset-4">{asset.alt}</a>
                <span className="text-muted"> · {asset.mimeType}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
