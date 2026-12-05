"use client";

import Link from "next/link";
import { buttonClass, buttonSecondaryClass } from "@/lib/styles";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <p className="text-sm font-semibold uppercase tracking-widest text-muted">500</p>
      <h1 className="mt-2 font-serif text-4xl">The desk hit an error.</h1>
      <p className="mt-4 text-muted">This page did not finish rendering. You can try again, or return home.</p>
      {error.digest ? <p className="mt-2 font-mono text-xs text-muted">Reference {error.digest}</p> : null}
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className={buttonClass}>Try again</button>
        <Link href="/" className={buttonSecondaryClass}>Home</Link>
      </div>
    </div>
  );
}
