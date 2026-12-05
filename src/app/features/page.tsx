import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";
import { RULE_CATALOG } from "@/lib/rule-catalog";

export const metadata: Metadata = {
  title: "Features",
  description: "The rule catalog, the job queue, roles, and the feature flag behind Codewarden.",
};

export default function FeaturesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro
        eyebrow="Features"
        title="A rule pass with a paper trail."
        lede="The product is the review record: findings, a draft diff, a decision, and the job that produced them."
      />
      <div className="mt-10 space-y-6">
        {RULE_CATALOG.map((rule) => (
          <article key={rule.code} className="panel p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{rule.severity}</p>
            <h2 className="mt-1 font-serif text-2xl">{rule.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{rule.detail}</p>
            <p className="mt-2 font-mono text-xs">{rule.code}</p>
          </article>
        ))}
      </div>
      <section className="prose-desk mt-10">
        <h2>Queue</h2>
        <p>
          Creating a review inserts a Job row with type CODE_REVIEW. Run it from the review page, from the admin jobs screen, or with npm run jobs. Failed jobs can be retried. The payload is the review id. The worker does not shell out to the snippet.
        </p>
        <h2>Roles</h2>
        <p>
          ADMIN, STAFF, and USER live in the database with permissions. Staff can run the desk, edit content, and manage jobs. Staff cannot edit roles or delete users. Those two actions check the role name on the server, not only the button.
        </p>
        <h2>Feature flag</h2>
        <p>
          rulesEnabled is a Setting. When it is false, the worker still completes the job, clears findings, and records that the runner was off. Turn it back on and the next run writes findings again.
        </p>
        <h2>Export</h2>
        <p>Staff and admins can download findings as CSV from the findings desk. Cells that start with a formula character are prefixed so a spreadsheet does not execute them.</p>
      </section>
    </div>
  );
}
