import type { Metadata } from "next";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Banner, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  const notes = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageIntro eyebrow="Notifications" title="What the desk told you." />
        <form action={markAllNotificationsRead}>
          <SubmitButton className={buttonSecondaryClass} pendingLabel="Marking">Mark all read</SubmitButton>
        </form>
      </div>
      <Banner notice={query.notice} />
      {notes.length === 0 ? <p className="text-sm text-muted">No notifications yet.</p> : null}
      <ul className="space-y-3">
        {notes.map((note) => (
          <li key={note.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold">{note.title}</h2>
              <Badge value={note.read ? "read" : "new"} />
              <span className="text-xs text-muted">{formatWhen(note.createdAt)}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{note.body}</p>
            {note.read ? null : (
              <form action={markNotificationRead} className="mt-3">
                <input type="hidden" name="id" value={note.id} />
                <SubmitButton className={buttonClass} pendingLabel="Saving">Mark read</SubmitButton>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
