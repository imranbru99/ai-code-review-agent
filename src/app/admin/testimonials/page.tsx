import { createTestimonialAction, deleteTestimonialAction, updateTestimonialAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const quotes = await prisma.testimonial.findMany({ orderBy: { rating: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Testimonials" title="Quotes on the home page" />
      <Banner notice={query.notice} />
      <form action={createTestimonialAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Author" name="author" required />
        <Field label="Role" name="role" required />
        <Field label="Company" name="company" required />
        <Field label="Rating" name="rating" type="number" required defaultValue="5" />
        <TextArea label="Quote" name="quote" required rows={3} />
        <SubmitButton className={buttonClass}>Save quote</SubmitButton>
      </form>
      {quotes.map((quote) => (
        <div key={quote.id} className="panel space-y-3 p-4">
          <form action={updateTestimonialAction} className="grid gap-3 md:grid-cols-2">
            <input type="hidden" name="id" value={quote.id} />
            <Field label="Author" name="author" id={`${quote.id}-author`} required defaultValue={quote.author} />
            <Field label="Role" name="role" id={`${quote.id}-role`} required defaultValue={quote.role} />
            <Field label="Company" name="company" id={`${quote.id}-company`} required defaultValue={quote.company} />
            <Field label="Rating" name="rating" id={`${quote.id}-rating`} type="number" required defaultValue={String(quote.rating)} />
            <TextArea label="Quote" name="quote" id={`${quote.id}-quote`} required defaultValue={quote.quote} rows={3} />
            <SubmitButton className={buttonClass}>Update quote</SubmitButton>
          </form>
          <DeleteForm action={deleteTestimonialAction} id={quote.id} />
        </div>
      ))}
    </div>
  );
}
