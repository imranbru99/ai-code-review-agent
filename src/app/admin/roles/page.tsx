import { createRoleAction, deleteRoleAction, updateRoleAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { requireAdmin } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  await requireAdmin();
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({ include: { permissions: true, _count: { select: { users: true } } }, orderBy: { name: "asc" } }),
    prisma.permission.findMany({ orderBy: { code: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Roles" title="Roles and permissions" lede="ADMIN, STAFF, and USER stay. Staff cannot open this page." />
      <Banner notice={query.notice} />
      <form action={createRoleAction} className="panel grid gap-3 p-4">
        <Field label="Name" name="name" required hint="Stored in uppercase." />
        <TextArea label="Description" name="description" rows={2} />
        <SubmitButton className={buttonClass}>Create role</SubmitButton>
      </form>
      {roles.map((role) => {
        const selected = new Set(role.permissions.map((link) => link.permissionId));
        return (
          <div key={role.id} className="panel space-y-3 p-4">
            <form action={updateRoleAction} className="space-y-3">
              <input type="hidden" name="id" value={role.id} />
              <h2 className="font-serif text-2xl">{role.name}</h2>
              <p className="text-sm text-muted">{role._count.users} users</p>
              <TextArea label="Description" name="description" id={`${role.id}-description`} defaultValue={role.description} rows={2} />
              <fieldset>
                <legend className="text-sm font-medium">Permissions</legend>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  {permissions.map((permission) => (
                    <label key={permission.id} className="flex items-start gap-2 text-sm">
                      <input type="checkbox" name="permissionId" value={permission.id} defaultChecked={selected.has(permission.id)} />
                      <span><span className="font-mono text-xs">{permission.code}</span><br />{permission.description}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <SubmitButton className={buttonClass}>Save role</SubmitButton>
            </form>
            {role.name !== "ADMIN" && role.name !== "STAFF" && role.name !== "USER" ? (
              <DeleteForm action={deleteRoleAction} id={role.id} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
