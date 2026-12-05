import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SessionPayload } from "@/lib/session-edge";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

const links = [
  ["/features", "Features"],
  ["/pricing", "Pricing"],
  ["/blog", "Blog"],
  ["/about", "About"],
  ["/contact", "Contact"],
] as const;

export function SiteHeader({ session }: { session: SessionPayload | null }) {
  const staff = session?.role === "ADMIN" || session?.role === "STAFF";
  return (
    <header className="border-b border-line bg-background/90">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Logo />
        <nav className="hidden items-center gap-5 md:flex" aria-label="Primary">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="text-sm text-muted hover:text-foreground">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          {session ? (
            <>
              <Link href="/dashboard" className={buttonSecondaryClass}>
                Desk
              </Link>
              {staff ? (
                <Link href="/admin" className={buttonSecondaryClass}>
                  Admin
                </Link>
              ) : null}
              <form action={logout}>
                <SubmitButton className={buttonClass} pendingLabel="Signing out">
                  Sign out
                </SubmitButton>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonSecondaryClass}>
                Sign in
              </Link>
              <Link href="/register" className={buttonClass}>
                Create account
              </Link>
            </>
          )}
        </div>
        <details className="w-full md:hidden">
          <summary className="cursor-pointer text-sm font-semibold">Menu</summary>
          <nav className="mt-3 flex flex-col gap-2" aria-label="Mobile">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="text-sm">
                {label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
