import Link from "next/link";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-muted">404</p>
      <h1 className="mt-2 font-serif text-4xl">That page is not on the desk.</h1>
      <p className="mt-4 text-muted">The address does not match a review, a note, or a public page.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className={buttonClass}>Home</Link>
        <Link href="/contact" className={buttonSecondaryClass}>Contact</Link>
      </div>
    </div>
  );
}
