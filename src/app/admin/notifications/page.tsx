import { createNotificationAction, deleteNotificationAction, updateNotificationAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, Field, PageIntro, SelectField, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function NotificationsAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, include: { user: true }, take: 40 }),
    prisma.user.findMany({ orderBy: { email: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Notifications" title="Desk messages" lede="Messages land on the recipient account. The user can mark them read." />
      <Banner notice={query.notice} />
      <form action={createNotificationAction} className="panel grid gap-3 p-4">
        <SelectField label="User" name="userId" required>
          {users.map((user) => <option key={user.id} value={user.id}>{user.email}</option>)}
        </SelectField>
        <Field label="Title" name="title" required />
        <TextArea label="Body" name="body" required rows={3} />
        <SubmitButton className={buttonClass}>Send notification</SubmitButton>
      </form>
      {notes.map((note) => (
        <div key={note.id} className="panel space-y-3 p-4">
          <p className="text-sm text-muted">{note.user.email}</p>
          <form action={updateNotificationAction} className="grid gap-3">
            <input type="hidden" name="id" value={note.id} />
            <Field label="Title" name="title" id={`${note.id}-title`} required defaultValue={note.title} />
            <TextArea label="Body" name="body" id={`${note.id}-body`} required defaultValue={note.body} rows={2} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="read" value="true" defaultChecked={note.read} />
              Read
            </label>
            <div className="flex items-center gap-2"><Badge value={note.read ? "read" : "new"} /><SubmitButton className={buttonClass}>Save</SubmitButton></div>
          </form>
          <DeleteForm action={deleteNotificationAction} id={note.id} />
        </div>
      ))}
    </div>
  );
}
