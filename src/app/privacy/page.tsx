import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Codewarden stores: accounts, snippets, findings, and contact messages.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageIntro eyebrow="Privacy" title="What the desk keeps." lede="Codewarden stores the account, the snippet, the findings, and the decision. It does not send the snippet to a third-party model." />
      <div className="prose-desk">
        <h2>Accounts</h2>
        <p>We store your name, email, a bcrypt hash of the password, a role, and whether you want a notification when a review finishes. The session is a signed JWT in an httpOnly cookie.</p>
        <h2>Snippets</h2>
        <p>Source text you paste or upload is saved on the review row so the job can be rerun. Treat the desk as a place that holds code, including anything you accidentally paste.</p>
        <h2>Messages</h2>
        <p>Contact form submissions are stored with name, email, subject, and message for the admin queue.</p>
        <h2>Retention</h2>
        <p>The retentionDays setting records the intended window. This build does not auto-delete rows. An admin can delete reviews, messages, and users directly.</p>
        <h2>Cookies</h2>
        <p>The session cookie is cr_session. Theme choice stays in localStorage on your browser and is not sent as an account field.</p>
      </div>
    </div>
  );
}
