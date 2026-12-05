import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/app/actions/auth";
import { SubmitButton } from "@/components/submit-button";
import { Banner, Field, PageIntro } from "@/components/ui";
import { buttonClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string; next?: string }> }) {
  const query = await searchParams;
  const nextPath = query.next && query.next.startsWith("/") && !query.next.startsWith("//") ? query.next : "/dashboard";
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 lg:grid-cols-2">
      <div>
        <PageIntro eyebrow="Sign in" title="Open the desk." lede="The session is an httpOnly cookie. It lasts seven days." />
        <form action={login} className="panel mt-6 space-y-4 p-5">
          <Banner error={query.error} notice={query.notice} />
          <input type="hidden" name="next" value={nextPath} />
          <Field label="Email" name="email" type="email" required autoComplete="username" />
          <Field label="Password" name="password" type="password" required autoComplete="current-password" />
          <SubmitButton className={buttonClass} pendingLabel="Signing in">Sign in</SubmitButton>
          <p className="text-sm text-muted">
            No account yet? <Link href="/register" className="font-semibold underline underline-offset-4">Create one</Link>
          </p>
        </form>
      </div>
      <aside className="panel h-fit p-5">
        <h2 className="font-serif text-2xl">Evaluation logins</h2>
        <p className="mt-2 text-sm text-muted">These accounts are seeded for this desk. Change them before any shared deployment.</p>
        <ul className="mt-4 space-y-3 font-mono text-sm">
          <li>admin@codereview.test<br />Admin12345!</li>
          <li>staff@codereview.test<br />Staff12345!</li>
          <li>user@codereview.test<br />User12345!</li>
        </ul>
      </aside>
    </div>
  );
}
