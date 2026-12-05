import { createPlanAction, deletePlanAction, updatePlanAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Pricing" title="Plans" lede="One feature per line. The public page links people to register. It does not take a card." />
      <Banner notice={query.notice} />
      <form action={createPlanAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Price per month" name="priceMonthly" type="number" required defaultValue="0" />
        <Field label="Sort order" name="sortOrder" type="number" required defaultValue="0" />
        <TextArea label="Description" name="description" required rows={2} />
        <TextArea label="Features" name="features" required rows={4} hint="One feature per line." />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="highlighted" value="true" /> Highlight</label>
        <SubmitButton className={buttonClass}>Save plan</SubmitButton>
      </form>
      {plans.map((plan) => (
        <div key={plan.id} className="panel space-y-3 p-4">
          <form action={updatePlanAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={plan.id} />
            <Field label="Name" name="name" id={`${plan.id}-name`} required defaultValue={plan.name} />
            <Field label="Price per month" name="priceMonthly" id={`${plan.id}-price`} type="number" required defaultValue={String(plan.priceMonthly)} />
            <Field label="Sort order" name="sortOrder" id={`${plan.id}-sort`} type="number" required defaultValue={String(plan.sortOrder)} />
            <TextArea label="Description" name="description" id={`${plan.id}-description`} required defaultValue={plan.description} rows={2} />
            <TextArea label="Features" name="features" id={`${plan.id}-features`} required defaultValue={plan.features} rows={4} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="highlighted" value="true" defaultChecked={plan.highlighted} /> Highlight
            </label>
            <SubmitButton className={buttonClass}>Update plan</SubmitButton>
          </form>
          <DeleteForm action={deletePlanAction} id={plan.id} />
        </div>
      ))}
    </div>
  );
}
