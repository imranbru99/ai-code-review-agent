import Link from "next/link";
import { RULE_CATALOG } from "@/lib/rule-catalog";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/format";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata = { title: "Review desk" };

async function loadHome() {
  try {
    const [plans, quotes, posts] = await Promise.all([
      prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.testimonial.findMany({ orderBy: { rating: "desc" }, take: 3 }),
      prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 2 }),
    ]);
    return { plans, quotes, posts };
  } catch {
    return { plans: [], quotes: [], posts: [] };
  }
}

export default async function HomePage() {
  const { plans, quotes, posts } = await loadHome();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Codewarden",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    description: "Deterministic code review that writes findings and a suggested patch without executing the snippet.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">AI code review and auto-fix agent</p>
          <h1 className="mt-3 max-w-xl font-serif text-5xl leading-[1.05] md:text-6xl">Catch the defects a tired reviewer would still mark.</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Paste a snippet or drop in a small text file. Codewarden queues a CODE_REVIEW job, runs a deterministic rule pass, and writes a unified diff. You accept or reject the patch. The snippet is never executed.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/register" className={buttonClass}>Create an account</Link>
            <Link href="/features" className={buttonSecondaryClass}>Read the rules</Link>
          </div>
        </div>
        <aside className="panel p-5 font-mono text-xs leading-6" aria-label="Sample review slip">
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted">Desk copy · billing webhook</p>
          <p className="mt-3 text-bad">error HARDCODED_SECRET line 3</p>
          <p className="text-warn">warn CONSOLE_LOG line 9</p>
          <p className="text-warn">warn ANY_TYPE line 5</p>
          <p className="text-info">info TODO_LEFT line 16</p>
          <pre className="mt-4 overflow-x-auto text-foreground">{`--- a/snippet.ts
+++ b/snippet.ts
-const stripeSecret = "sk_live_…";
+const stripeSecret = "***REDACTED***";
-console.log("billing payload", body);`}</pre>
        </aside>
      </section>

      <section className="mt-16 grid gap-4 md:grid-cols-4" aria-label="How a review moves">
        {[
          ["1. Paste", "A developer drops a snippet or a file under 100 KB."],
          ["2. Queue", "Create enqueues a CODE_REVIEW job. Nothing runs by surprise."],
          ["3. Read", "The rule runner writes findings and a draft diff."],
          ["4. Decide", "Accept or reject. Status changes. The file stays put."],
        ].map(([title, body]) => (
          <article key={title} className="panel p-4">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
          </article>
        ))}
      </section>

      <section className="mt-16">
        <h2 className="font-serif text-3xl">Seven rules, no mystery model</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {RULE_CATALOG.map((rule) => (
            <article key={rule.code} className="border-t border-line pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{rule.severity} · {rule.code}</p>
              <h3 className="mt-1 text-lg font-semibold">{rule.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{rule.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {quotes.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-serif text-3xl">From desks already using the pass</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {quotes.map((quote) => (
              <blockquote key={quote.id} className="panel p-4">
                <p className="text-sm leading-relaxed">“{quote.quote}”</p>
                <footer className="mt-3 text-sm text-muted">
                  {quote.author}, {quote.role}, {quote.company}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      ) : null}

      {posts.length > 0 ? (
        <section className="mt-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-serif text-3xl">Desk notes</h2>
            <Link href="/blog" className="text-sm font-semibold underline underline-offset-4">All notes</Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {posts.map((post) => (
              <article key={post.id} className="panel p-5">
                <h3 className="font-serif text-2xl"><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{post.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {plans.length > 0 ? (
        <section className="mt-16">
          <h2 className="font-serif text-3xl">Plans</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article key={plan.id} className={`panel p-5 ${plan.highlighted ? "border-accent" : ""}`}>
                <h3 className="font-serif text-2xl">{plan.name}</h3>
                <p className="mt-2 text-3xl">{money(plan.priceMonthly)}<span className="text-base text-muted"> / month</span></p>
                <p className="mt-2 text-sm text-muted">{plan.description}</p>
                <Link href="/pricing" className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4">Compare plans</Link>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
