import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Bench, Team, and Ward plans for the Codewarden review desk.",
};

export default async function PricingPage() {
  let plans: Awaited<ReturnType<typeof prisma.pricingPlan.findMany>> = [];
  try {
    plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  } catch {
    plans = [];
  }
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <PageIntro
        eyebrow="Pricing"
        title="Three seats. One evaluation desk."
        lede="The prices describe how Codewarden is sold. This copy of the desk unlocks every control so you can try the queue, the roles, and the export without a card form."
      />
      {plans.length === 0 ? (
        <p className="mt-8 text-sm text-muted">Plans appear after the database is seeded.</p>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className={`panel flex flex-col p-5 ${plan.highlighted ? "border-accent" : ""}`}>
              <h2 className="font-serif text-3xl">{plan.name}</h2>
              <p className="mt-2 text-4xl">{money(plan.priceMonthly)}<span className="text-base text-muted"> / month</span></p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{plan.description}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {plan.features.split("\n").filter(Boolean).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <Link href="/register" className={`${buttonClass} mt-6`}>Create an account</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
