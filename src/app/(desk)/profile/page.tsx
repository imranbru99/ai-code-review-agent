import type { Metadata } from "next";
import { updateProfile } from "@/app/actions/account";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guards";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const query = await searchParams;
  const user = await requireUser();
  return (
    <div className="mx-auto w-full max-w-xl space-y-6 px-4 py-10">
      <PageIntro eyebrow="Profile" title={user.name} lede={`${user.email} · ${user.role.name} · joined ${formatWhen(user.createdAt)}`} />
      <Banner notice={query.notice} error={query.error} />
      <form action={updateProfile} className="panel space-y-4 p-5">
        <Field label="Name" name="name" required defaultValue={user.name} />
        <Field label="Title" name="title" defaultValue={user.title} hint="Shown only on this profile." />
        <TextArea label="Bio" name="bio" defaultValue={user.bio} rows={4} maxLength={500} />
        <SubmitButton className={buttonClass} pendingLabel="Saving">Save profile</SubmitButton>
      </form>
    </div>
  );
}
