import type { Metadata } from "next";
import { changePassword, updateSettings } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { requireUser } from "@/lib/guards";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  return (
    <div className="mx-auto w-full max-w-xl space-y-6 px-4 py-10">
      <PageIntro
        eyebrow="Settings"
        title="Session and notices"
        lede="The theme switch lives in the header and stays in this browser. Password changes take effect on the next sign-in."
      />
      <Banner notice={query.notice} error={query.error} />
      <form action={updateSettings} className="panel space-y-4 p-5">
        <input type="hidden" name="notifyOnReview" value="false" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="notifyOnReview" value="true" defaultChecked={user.notifyOnReview} />
          Notify me when a review finishes
        </label>
        <SubmitButton className={buttonClass} pendingLabel="Saving">Save settings</SubmitButton>
      </form>
      <form action={changePassword} className="panel space-y-4 p-5">
        <h2 className="font-serif text-2xl">Password</h2>
        <Field label="Current password" name="current" type="password" required autoComplete="current-password" />
        <Field label="New password" name="next" type="password" required minLength={8} autoComplete="new-password" />
        <Field label="Confirm new password" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
        <SubmitButton className={buttonClass} pendingLabel="Updating">Update password</SubmitButton>
      </form>
    </div>
  );
}
