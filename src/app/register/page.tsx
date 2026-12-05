import type { Metadata } from "next";
import Link from "next/link";
import { register } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const query = await searchParams;
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12">
      <PageIntro eyebrow="Register" title="Take a user seat." lede="New accounts are created as USER. An admin can promote them later." />
      <form action={register} className="panel mt-6 space-y-4 p-5">
        <Banner error={query.error} />
        <Field label="Name" name="name" required autoComplete="name" />
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        <Field label="Confirm password" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
        <SubmitButton className={buttonClass} pendingLabel="Creating">Create account</SubmitButton>
        <p className="text-sm text-muted">
          Already registered? <Link href="/login" className="font-semibold underline underline-offset-4">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
