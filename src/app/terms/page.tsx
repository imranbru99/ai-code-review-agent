import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using the Codewarden review desk.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Terms" title="Use the desk as a reviewer, not a runner." lede="Codewarden suggests text. You decide whether that text belongs in the codebase." />
      <div className="prose-desk">
        <h2>The patch is a suggestion</h2>
        <p>Accept and reject update a status. They do not apply the diff, compile the snippet, or execute it. You are responsible for any edit you later make by hand.</p>
        <h2>Rules are heuristics</h2>
        <p>The runner looks for patterns. It will miss issues a parser would catch, and it will sometimes flag a line that is fine. Read the finding before you treat it as a defect.</p>
        <h2>Accounts</h2>
        <p>Do not share the seeded evaluation passwords outside this desk. Admins can remove users. Staff cannot delete users or edit roles.</p>
        <h2>Acceptable use</h2>
        <p>Do not upload code you are not allowed to store. Do not use the desk to build attack material. The product reviews quality issues in source text.</p>
      </div>
    </div>
  );
}
