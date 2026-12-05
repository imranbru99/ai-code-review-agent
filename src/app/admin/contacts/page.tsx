import { createContactAction, deleteContactAction, updateContactAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Contact" title="Inbox" lede="Public form submissions are stored here. Status is new, read, or archived." />
      <Banner notice={query.notice} />
      <form action={createContactAction} className="panel grid gap-3 p-4">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required />
        <Field label="Subject" name="subject" required />
        <TextArea label="Message" name="message" required rows={3} />
        <SelectField label="Status" name="status" defaultValue="new">
          <option value="new">new</option>
          <option value="read">read</option>
          <option value="archived">archived</option>
        </SelectField>
        <SubmitButton className={buttonClass}>Record message</SubmitButton>
      </form>
      {messages.map((message) => (
        <article key={message.id} className="panel space-y-3 p-4">
          <p className="text-sm text-muted">{formatWhen(message.createdAt)} · {message.email}</p>
          <h2 className="font-semibold">{message.subject}</h2>
          <p className="text-sm">{message.name}</p>
          <p className="whitespace-pre-wrap text-sm">{message.message}</p>
          <form action={updateContactAction} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={message.id} />
            <SelectField label="Status" name="status" id={`${message.id}-status`} defaultValue={message.status}>
              <option value="new">new</option>
              <option value="read">read</option>
              <option value="archived">archived</option>
            </SelectField>
            <Badge value={message.status} />
            <SubmitButton className={buttonClass}>Update status</SubmitButton>
          </form>
          <DeleteForm action={deleteContactAction} id={message.id} />
        </article>
      ))}
    </div>
  );
}
