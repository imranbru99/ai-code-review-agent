import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { reviewSource } from "../src/lib/rules";
import { billingWebhookSource, goExportSource, localizeSnippet, pythonQuietSource } from "../src/lib/samples";

const permissions = [
  ["reviews.read", "Read reviews"],
  ["reviews.create", "Create reviews"],
  ["reviews.update", "Update reviews"],
  ["patches.decide", "Accept or reject patches"],
  ["admin.access", "Open the admin desk"],
  ["users.manage", "Create and edit users"],
  ["users.delete", "Delete users"],
  ["roles.manage", "Edit roles and their permissions"],
  ["jobs.manage", "Run and retry jobs"],
  ["settings.manage", "Edit settings"],
  ["blog.manage", "Edit the blog"],
  ["content.manage", "Edit pricing, testimonials, contact, and media"],
  ["audit.read", "Read the audit log"],
  ["findings.export", "Export findings"],
  ["notifications.manage", "Manage notifications"],
] as const;

const staffDenied = new Set(["users.delete", "roles.manage"]);
const userAllowed = new Set(["reviews.read", "reviews.create", "reviews.update", "patches.decide"]);

async function main() {
  await prisma.job.deleteMany();
  await prisma.patch.deleteMany();
  await prisma.finding.deleteMany();
  await prisma.review.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.repository.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();

  const permissionRows = await Promise.all(
    permissions.map(([code, description]) => prisma.permission.create({ data: { code, description } })),
  );
  const [adminRole, staffRole, userRole] = await Promise.all([
    prisma.role.create({
      data: { name: "ADMIN", description: "Full desk control, including roles and user deletion." },
    }),
    prisma.role.create({
      data: { name: "STAFF", description: "Leads can run the queue, content, and exports. They cannot edit roles or delete users." },
    }),
    prisma.role.create({
      data: { name: "USER", description: "Developers review their own snippets and decide on draft patches." },
    }),
  ]);

  const links = [
    ...permissionRows.map((row) => ({ roleId: adminRole.id, permissionId: row.id })),
    ...permissionRows
      .filter((row) => !staffDenied.has(row.code))
      .map((row) => ({ roleId: staffRole.id, permissionId: row.id })),
    ...permissionRows
      .filter((row) => userAllowed.has(row.code))
      .map((row) => ({ roleId: userRole.id, permissionId: row.id })),
  ];
  await prisma.rolePermission.createMany({ data: links });

  const [adminHash, staffHash, userHash] = await Promise.all([
    bcrypt.hash("Admin12345!", 10),
    bcrypt.hash("Staff12345!", 10),
    bcrypt.hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      email: "admin@codereview.test",
      name: "Amina Rahman",
      title: "Desk admin",
      bio: "Keeps roles, retention, and the rules flag honest.",
      passwordHash: adminHash,
      roleId: adminRole.id,
    },
  });
  const staff = await prisma.user.create({
    data: {
      email: "staff@codereview.test",
      name: "Owen Blake",
      title: "Review lead",
      bio: "Watches the queue and the finding export for the billing team.",
      passwordHash: staffHash,
      roleId: staffRole.id,
    },
  });
  const user = await prisma.user.create({
    data: {
      email: "user@codereview.test",
      name: "Jules Ortega",
      title: "Product engineer",
      bio: "Pastes the webhook handler before opening a pull request.",
      passwordHash: userHash,
      roleId: userRole.id,
    },
  });

  const [harbor, billing, ledger] = await Promise.all([
    prisma.repository.create({
      data: {
        name: "harbor-web",
        language: "TypeScript",
        defaultBranch: "main",
        description: "Customer-facing billing pages and the webhook route.",
      },
    }),
    prisma.repository.create({
      data: {
        name: "billing-hooks",
        language: "Python",
        defaultBranch: "trunk",
        description: "Ledger writers that should never swallow an exception.",
      },
    }),
    prisma.repository.create({
      data: {
        name: "ledger-export",
        language: "Go",
        defaultBranch: "main",
        description: "Nightly export used by finance.",
      },
    }),
  ]);

  const billingSource = billingWebhookSource();
  const pythonSource = pythonQuietSource;
  const goSource = goExportSource();
  const labelSource = localizeSnippet;
  const pythonReviewResult = reviewSource(pythonSource, "python");
  const labelReviewResult = reviewSource(labelSource, "typescript");

  const queuedBilling = await prisma.review.create({
    data: {
      title: "Billing webhook handler",
      language: "typescript",
      sourceText: billingSource,
      status: "queued",
      summary: "Waiting in the CODE_REVIEW queue.",
      userId: user.id,
      repositoryId: harbor.id,
    },
  });
  const reviewedPython = await prisma.review.create({
    data: {
      title: "Quiet ledger write",
      language: "python",
      sourceText: pythonSource,
      status: "reviewed",
      summary: pythonReviewResult.summary,
      userId: user.id,
      repositoryId: billing.id,
      findings: {
        create: pythonReviewResult.findings.map((finding) => ({
          ruleCode: finding.ruleCode,
          severity: finding.severity,
          lineStart: finding.lineStart,
          message: finding.message,
          suggestion: finding.suggestion,
        })),
      },
      patches: { create: { diffText: pythonReviewResult.diffText, status: "draft" } },
    },
  });
  const appliedLabel = await prisma.review.create({
    data: {
      title: "Plan label helper",
      language: "typescript",
      sourceText: labelSource,
      status: "applied",
      summary: labelReviewResult.summary,
      userId: user.id,
      repositoryId: harbor.id,
      findings: {
        create: labelReviewResult.findings.map((finding) => ({
          ruleCode: finding.ruleCode,
          severity: finding.severity,
          lineStart: finding.lineStart,
          message: finding.message,
          suggestion: finding.suggestion,
        })),
      },
      patches: { create: { diffText: labelReviewResult.diffText, status: "accepted" } },
    },
  });
  const queuedGo = await prisma.review.create({
    data: {
      title: "Audit export builder",
      language: "go",
      sourceText: goSource,
      status: "queued",
      summary: "Waiting in the CODE_REVIEW queue.",
      userId: staff.id,
      repositoryId: ledger.id,
    },
  });

  await prisma.job.createMany({
    data: [
      { type: "CODE_REVIEW", payload: JSON.stringify({ reviewId: queuedBilling.id }), status: "pending" },
      { type: "CODE_REVIEW", payload: JSON.stringify({ reviewId: queuedGo.id }), status: "pending" },
      {
        type: "CODE_REVIEW",
        payload: JSON.stringify({ reviewId: reviewedPython.id }),
        status: "succeeded",
        attempts: 1,
      },
      {
        type: "CODE_REVIEW",
        payload: JSON.stringify({ reviewId: appliedLabel.id }),
        status: "succeeded",
        attempts: 1,
      },
      {
        type: "CODE_REVIEW",
        payload: JSON.stringify({ reviewId: reviewedPython.id }),
        status: "failed",
        attempts: 1,
        lastError: "Worker stopped before the rule pass finished. Retry to run it again.",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        title: "Patch waiting on Quiet ledger write",
        body: "The draft diff is ready. Accept or reject it. The snippet will stay as pasted.",
        read: false,
      },
      {
        userId: user.id,
        title: "Welcome to the desk",
        body: "Queue a snippet, run the review, and decide on the patch.",
        read: true,
      },
      {
        userId: admin.id,
        title: "New note from Northwind",
        body: "A contact message is waiting in the inbox.",
        read: false,
      },
    ],
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: user.id, action: "user.login", entity: "User", entityId: user.id, meta: "seeded history" },
      { userId: user.id, action: "review.create", entity: "Review", entityId: queuedBilling.id, meta: "Billing webhook handler" },
      { userId: user.id, action: "patch.accept", entity: "Patch", entityId: appliedLabel.id, meta: "Status only. Source was not rewritten." },
      { userId: admin.id, action: "settings.update", entity: "Setting", entityId: "rulesEnabled", meta: "true" },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "rulesEnabled", value: "true" },
      { key: "longFunctionLines", value: "30" },
      { key: "productName", value: "Codewarden" },
      { key: "supportEmail", value: "desk@codereview.test" },
      { key: "retentionDays", value: "90" },
    ],
  });

  await prisma.blogPost.createMany({
    data: [
      {
        slug: "deterministic-pass-before-the-model",
        title: "Keep a deterministic pass in front of the model",
        excerpt: "A future model can sit on the same queue. It should not be the first reader of a secret or an empty catch.",
        authorName: "Mina Rahman",
        published: true,
        content: `The expensive part of review is not finding a clever bug. It is noticing that a debug print, a TODO, and a live key are still in the diff.

## What the desk does first

Codewarden reads the snippet with rules that do not call out. Secrets, console.log, explicit any, empty catch blocks, TODO comments, long functions, and missing null checks become rows a person can sort.

## Where a model fits

The job row is the seam. Type CODE_REVIEW, payload with a review id, status pending. Today npm run jobs and the admin button claim those rows and run the rule engine. A later worker can claim the same shape and return findings plus a diff. If the rules flag is off, the job still completes and writes no findings, so the queue can be handed over without deleting history.

## What never happens

The suggested patch is text. Accepting it sets a status. The original snippet stays in the review row, and nothing on the desk executes it.`,
      },
      {
        slug: "reading-a-diff-you-did-not-apply",
        title: "Read the diff before you treat it as a fix",
        excerpt: "A unified diff is a proposal. The useful habit is to reject the lines that only look mechanical.",
        authorName: "Owen Blake",
        published: true,
        content: `A redacted secret is a good suggestion. Rewriting a long function into a comment is not a refactor. Both can show up in the same patch, and both deserve a human glance.

## How to read the draft

Start with error findings. Those are the lines that should not merge: a credential, a swallowed exception, a find() used as if it always returns a row.

Then read warnings. console.log and any are real, but the replacement is mechanical. unknown is safer than any only if the next edit actually narrows it.

## Reject is a complete decision

Reject keeps the review in the reviewed state and leaves the snippet alone. That is the right outcome when the diff is noisy. Run the review again after you edit the paste. Draft patches are replaced. An accepted patch is left in place so the decision is not overwritten.

## Hand the rest to the tracker

Info findings exist so a TODO does not hide in a comment. Move the work to the tracker or delete the note. The desk will keep flagging it until the comment is gone.`,
      },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      {
        author: "Priya Shah",
        role: "Staff engineer",
        company: "Northwind Ledger",
        quote: "The webhook review caught a live-looking key and an empty catch before the pull request ever opened.",
        rating: 5,
      },
      {
        author: "Elias Ward",
        role: "Engineering lead",
        company: "Paperline Health",
        quote: "I export the error findings on Monday and we clear them before the release branch is cut.",
        rating: 5,
      },
      {
        author: "June Okonkwo",
        role: "Developer",
        company: "Fieldnote Studio",
        quote: "Accepting the patch does not surprise me. It records the decision and leaves the file where I pasted it.",
        rating: 4,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Bench",
        priceMonthly: 0,
        description: "A personal desk for snippet reviews and draft patches.",
        features: "30 stored reviews\nDeterministic rule pass\nDraft unified diffs\nPersonal notifications",
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Team",
        priceMonthly: 29,
        description: "A shared desk for leads who need the queue, the audit, and the export.",
        features: "Shared repositories\nStaff role\nAudit log\nCSV export of findings\nJob monitor",
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Ward",
        priceMonthly: 79,
        description: "The full control room: flags, retention, and priority on the same queue.",
        features: "Everything in Team\nRules feature flag\nRetention setting\nRole administration\nPriority processing on this desk",
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.createMany({
    data: [
      {
        name: "Lina Costa",
        email: "lina@northwind.example",
        subject: "Retention for billing snippets",
        message: "We want the 90 day retention note applied to webhook reviews that contain redacted keys. Can the desk show that window on the review itself?",
        status: "new",
      },
      {
        name: "Samir Adeyemi",
        email: "samir@fieldnote.example",
        subject: "Staff access to the export",
        message: "Our leads need the findings CSV and the job retry button, but they should not be able to delete an engineer account. Does the staff role already work that way?",
        status: "read",
      },
    ],
  });

  await prisma.mediaAsset.create({
    data: {
      filename: "mark.svg",
      mimeType: "image/svg+xml",
      url: "/brand/mark.svg",
      alt: "Codewarden mark",
      uploadedById: admin.id,
    },
  });

  const findingCount = await prisma.finding.count();
  console.log(`Seeded users, ${findingCount} findings, and pending CODE_REVIEW jobs.`);
  console.log("admin@codereview.test / Admin12345!");
  console.log("staff@codereview.test / Staff12345!");
  console.log("user@codereview.test / User12345!");
}

main()
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
