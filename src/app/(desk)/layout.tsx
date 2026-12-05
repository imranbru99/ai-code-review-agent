import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guards";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const links = [
  ["/dashboard", "Overview"],
  ["/reviews", "Reviews"],
  ["/reviews/new", "New review"],
  ["/notifications", "Notifications"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
] as const;

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div>
      <div className="border-b border-line">
        <nav className="mx-auto flex w-full max-w-6xl gap-4 overflow-x-auto px-4 py-3 text-sm" aria-label="Desk">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap font-semibold">
              {label}
            </Link>
          ))}
          <span className="ml-auto text-muted">{user.role.name}</span>
        </nav>
      </div>
      {children}
    </div>
  );
}
