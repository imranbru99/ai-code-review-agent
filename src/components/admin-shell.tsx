import Link from "next/link";

const links = [
  ["/admin", "Overview", false],
  ["/admin/reviews", "Reviews", false],
  ["/admin/findings", "Findings", false],
  ["/admin/patches", "Patches", false],
  ["/admin/repositories", "Repositories", false],
  ["/admin/jobs", "Jobs", false],
  ["/admin/users", "Users", false],
  ["/admin/roles", "Roles", true],
  ["/admin/permissions", "Permissions", false],
  ["/admin/notifications", "Notifications", false],
  ["/admin/audit", "Audit log", false],
  ["/admin/blog", "Blog", false],
  ["/admin/contacts", "Contact", false],
  ["/admin/testimonials", "Testimonials", false],
  ["/admin/pricing", "Pricing", false],
  ["/admin/media", "Media", false],
  ["/admin/settings", "Settings", false],
] as const;

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: string };
  children: React.ReactNode;
}) {
  const visible = links.filter((item) => !item[2] || user.role === "ADMIN");
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[220px_1fr]">
      <aside className="panel h-fit p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Admin desk</p>
        <p className="mt-2 text-sm font-semibold">{user.name}</p>
        <p className="text-xs text-muted">{user.role}</p>
        <nav className="mt-4 flex flex-col gap-1" aria-label="Admin">
          {visible.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-sm px-2 py-1 text-sm hover:bg-background">
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
