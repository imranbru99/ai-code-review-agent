import { deleteSettingAction, saveSettingAction, toggleRulesAction } from "@/app/admin/actions";
import { DeleteForm } from "@/components/delete-form";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default async function SettingsAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const rules = settings.find((setting) => setting.key === "rulesEnabled");
  const enabled = (rules?.value ?? "true") !== "false";
  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Settings" title="Desk switches" lede="rulesEnabled turns the deterministic runner on or off. The queue still accepts jobs." />
      <Banner notice={query.notice} />
      <form action={toggleRulesAction} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <p>Rules engine is <strong>{enabled ? "on" : "off"}</strong>.</p>
        <SubmitButton className={buttonClass}>{enabled ? "Turn rules off" : "Turn rules on"}</SubmitButton>
      </form>
      <form action={saveSettingAction} className="panel grid gap-3 p-4 md:grid-cols-2">
        <Field label="Key" name="key" required hint="camelCase, for example retentionDays" />
        <Field label="Value" name="value" required />
        <SubmitButton className={buttonSecondaryClass}>Save setting</SubmitButton>
      </form>
      <ul className="space-y-3">
        {settings.map((setting) => (
          <li key={setting.id} className="panel space-y-3 p-4">
            <form action={saveSettingAction} className="grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
              <Field label="Key" name="key" id={`${setting.id}-key`} required defaultValue={setting.key} />
              <Field label="Value" name="value" id={`${setting.id}-value`} required defaultValue={setting.value} />
              <SubmitButton className={buttonClass}>Save</SubmitButton>
            </form>
            <DeleteForm action={deleteSettingAction} id={setting.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
