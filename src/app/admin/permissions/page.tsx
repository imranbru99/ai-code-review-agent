import { createPermissionAction, deletePermissionAction, updatePermissionAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { canEditRoles, requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function PermissionsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const actor = await requireStaff();
  const admin = canEditRoles(actor);
  const permissions = await prisma.permission.findMany({ orderBy: { code: "asc" }, include: { _count: { select: { roles: true } } } });
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Permissions" title="Permission catalog" lede="Staff can read the catalog. Only an admin can add, edit, or remove codes." />
      <Banner notice={query.notice} />
      {admin ? (
        <form action={createPermissionAction} className="panel grid gap-3 p-4 md:grid-cols-2">
          <Field label="Code" name="code" required hint="Example: reports.read" />
          <Field label="Description" name="description" required />
          <SubmitButton className={buttonClass}>Create permission</SubmitButton>
        </form>
      ) : null}
      <ul className="space-y-3">
        {permissions.map((permission) => (
          <li key={permission.id} className="panel space-y-3 p-4">
            <p className="font-mono text-sm">{permission.code} · {permission._count.roles} roles</p>
            {admin ? (
              <>
                <form action={updatePermissionAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="id" value={permission.id} />
                  <Field label="Description" name="description" id={`${permission.id}-description`} defaultValue={permission.description} />
                  <SubmitButton className={buttonClass}>Save</SubmitButton>
                </form>
                <DeleteForm action={deletePermissionAction} id={permission.id} />
              </>
            ) : <p className="text-sm">{permission.description}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
