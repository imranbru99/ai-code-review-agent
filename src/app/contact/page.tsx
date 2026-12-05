import type { Metadata } from "next";
import { sendContact } from "@/app/actions/contact";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write the Codewarden desk. Messages are stored for the admin queue.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12">
      <PageIntro
        eyebrow="Contact"
        title="Write the desk."
        lede="Questions about a review, a role, or a retention window land in the contact queue. We reply to the address you enter."
      />
      <div className="mt-6">
        <Banner notice={query.notice} error={query.error} />
      </div>
      <form action={sendContact} className="panel mt-6 space-y-4 p-5">
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="companyWebsite">Company website</label>
          <input id="companyWebsite" name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </div>
        <Field label="Name" name="name" required autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Subject" name="subject" required maxLength={140} />
        <TextArea label="Message" name="message" required rows={6} maxLength={5000} hint="At least 20 characters." />
        <SubmitButton className={buttonClass} pendingLabel="Sending">Send message</SubmitButton>
      </form>
    </div>
  );
}
