import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 64 64" className="h-8 w-8" aria-hidden="true">
        <rect width="64" height="64" rx="6" fill="currentColor" />
        <path d="M18 44V20h6l8 14 8-14h6v24h-5V29l-7 12h-4l-7-12v15h-5z" fill="var(--accent)" />
      </svg>
      <span>Codewarden</span>
    </Link>
  );
}
