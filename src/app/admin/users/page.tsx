import { createUserAction, deleteUserAction, updateUserAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, SelectField } from "@/components/ui";
import { canDeleteUsers, canEditRoles, requireStaff } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/lib/styles";

export default async function UsersAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const actor = await requireStaff();
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ include: { role: true }, orderBy: { email: "asc" } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const admin = canEditRoles(actor);
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Users" title="Accounts" lede="Staff can add users as USER and edit names. Only an admin can change roles or delete users." />
      <Banner notice={query.notice} />
      <form action={createUserAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required />
        <Field label="Password" name="password" type="password" required minLength={8} />
        <Field label="Title" name="title" />
        {admin ? (
          <SelectField label="Role" name="roleId" required defaultValue={roles.find((role) => role.name === "USER")?.id}>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </SelectField>
        ) : <p className="text-sm text-muted">New accounts are created as USER.</p>}
        <div className="md:col-span-2"><SubmitButton className={buttonClass}>Create user</SubmitButton></div>
      </form>
      <ul className="space-y-4">
        {users.map((user) => (
          <li key={user.id} className="panel space-y-3 p-4">
            <p className="text-sm text-muted">{user.email} · {user.role.name}</p>
            <form action={updateUserAction} className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={user.id} />
              <Field label="Name" name="name" id={`${user.id}-name`} required defaultValue={user.name} />
              <Field label="Title" name="title" id={`${user.id}-title`} defaultValue={user.title} />
              {admin ? (
                <SelectField label="Role" name="roleId" id={`${user.id}-role`} defaultValue={user.roleId}>
                  {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </SelectField>
              ) : null}
              <div className="md:col-span-2"><SubmitButton className={buttonClass}>Save user</SubmitButton></div>
            </form>
            {canDeleteUsers(actor) && user.id !== actor.id ? <DeleteForm action={deleteUserAction} id={user.id} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
