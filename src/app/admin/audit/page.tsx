import { createAuditAction, deleteAuditAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ notice?: string; q?: string }> }) {
  const query = await searchParams;
  const q = (query.q ?? "").trim();
  const logs = await prisma.auditLog.findMany({
    where: q ? { OR: [{ action: { contains: q } }, { entity: { contains: q } }, { meta: { contains: q } }] } : {},
    orderBy: { createdAt: "desc" },
    include: { user: true },
    take: 100,
  });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Audit" title="What changed" lede="Sign-ins, review runs, patch decisions, and admin edits land here." />
      <Banner notice={query.notice} />
      <form className="flex gap-2" method="get">
        <Field label="Filter" name="q" defaultValue={q} />
        <button type="submit" className={buttonClass}>Filter</button>
      </form>
      <form action={createAuditAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Action" name="action" required defaultValue="note" />
        <Field label="Entity" name="entity" required defaultValue="Note" />
        <Field label="Entity id" name="entityId" />
        <Field label="Meta" name="meta" />
        <SubmitButton className={buttonClass}>Add note</SubmitButton>
      </form>
      <ul className="space-y-3">
        {logs.map((log) => (
          <li key={log.id} className="panel space-y-2 p-4 text-sm">
            <p><span className="font-semibold">{log.action}</span> · {log.entity} {log.entityId}</p>
            <p className="text-muted">{log.user?.email ?? "system"} · {formatWhen(log.createdAt)}</p>
            {log.meta ? <p>{log.meta}</p> : null}
            <DeleteForm action={deleteAuditAction} id={log.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
