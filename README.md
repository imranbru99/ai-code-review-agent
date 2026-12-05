# Codewarden

Codewarden is an AI Code Review and Auto-Fix Agent for pasted snippets. A developer queues a review. A deterministic rule runner writes findings and a unified diff. Accepting or rejecting the patch changes a status only. The snippet is not rewritten and it is not executed.

A `CODE_REVIEW` job is the seam for a future model. No paid API is called.

Website: https://imrandev.bd

## Features

- **Queue.** Creating a review inserts a Job row with type CODE_REVIEW. Run it from the review page, from the admin jobs screen, or with npm run jobs. Failed jobs can be retried. The payload is the review id. The worker does not shell out to the snippet.
- **Roles.** ADMIN, STAFF, and USER live in the database with permissions. Staff can run the desk, edit content, and manage jobs. Staff cannot edit roles or delete users. Those two actions check the role name on the server, not only the button.
- **Feature flag.** rulesEnabled is a Setting. When it is false, the worker still completes the job, clears findings, and records that the runner was off. Turn it back on and the next run writes findings again.
- **Export.** Staff and admins can download findings as CSV from the findings desk. Cells that start with a formula character are prefixed so a spreadsheet does not execute them.
- **What it does.** The product is the review record: findings, a draft diff, a decision, and the job that produced them.
- **Patch waiting on Quiet ledger write.** The draft diff is ready. Accept or reject it. The snippet will stay as pasted.
- **Welcome to the desk.** Queue a snippet, run the review, and decide on the patch.
- **New note from Northwind.** A contact message is waiting in the inbox.
- **Hardcoded secrets.** Flags assigned passwords, API keys, private-key headers, and known token shapes such as sk_live, ghp_, and AKIA keys.
- **console.log.** Flags console.log calls left in the snippet. The draft patch drops whole-line calls.
- **Explicit any.** Flags TypeScript any in annotations, assertions, and simple generics. The draft patch rewrites them to unknown.
- **Empty catch.** Flags a catch block whose body is empty or only comments, and a Python except block that only passes. The draft patch rethrows.
- **TODO left in code.** Flags TODO notes in comments so they do not ship as someone else's memory.
- **Long functions.** Flags functions longer than the desk limit (30 lines unless settings change it).
- **Missing null checks.** Flags property access on values assigned null, None, or nil, immediate use of find or querySelector, and non-null assertions.

## Windows install

Requirements: Node.js 20 or newer, npm, and a terminal in this folder.

```powershell
cd C:\Users\USER\Documents\future950\apps\ai-code-review-agent
copy .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open http://localhost:3000.

If `.env` is already present, skip the copy. `DATABASE_URL` points at `prisma/dev.db`.

## Environment

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file, `file:./dev.db` (resolved under `prisma/`) |
| `AUTH_SECRET` | HMAC secret for the httpOnly session JWT. Use at least 32 characters. |
| `NEXT_PUBLIC_APP_URL` | Public origin used by metadata, sitemap, and robots. |

## Migrate, seed, develop, produce

```powershell
npx prisma db push
npm run db:seed
npm run dev
npm run build
npm start
npm run jobs
npm run check-rules
```

`npm run jobs` processes pending `CODE_REVIEW` jobs and exits. The admin Jobs page has the same button. Do not leave `npm run dev` running when you are finished.

## Evaluation logins

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@codereview.test | Admin12345! |
| STAFF | staff@codereview.test | Staff12345! |
| USER | user@codereview.test | User12345! |

Change these before any shared deployment. Staff can run the admin desk, content, jobs, and the findings CSV. Staff cannot edit roles or delete users.

## What the runner flags

- Hardcoded secrets and known token shapes
- `console.log`
- Explicit `any`
- Empty `catch` blocks, and Python `except` blocks that only `pass`
- `TODO` left in comments of the pasted snippet
- Functions longer than `longFunctionLines` (30 unless settings change it)
- Missing null checks: null or `None` values used later, immediate `find` chains, and non-null assertions

The draft patch redacts secrets, drops whole-line `console.log` calls, rewrites `any` to `unknown`, and rethrows empty catches. It is text. Accept and reject do not apply it.

Set `rulesEnabled` to `false` in Admin → Settings to complete jobs without findings.

## Structure

```
prisma/schema.prisma    models and SQLite
prisma/seed.ts          roles, reviews, content
scripts/process-jobs.ts worker entry for npm run jobs
src/middleware.ts       cookie gate for desk and admin routes
src/lib/rules.ts        deterministic reviewer
src/lib/jobs.ts         CODE_REVIEW queue
src/app                 public pages, user desk, admin
```

## Future model

Keep writing `Job` rows with `type = CODE_REVIEW` and `{ "reviewId": "..." }`. Replace the body of the worker with a model call that returns the same finding and patch fields. Leave `rulesEnabled` as the switch for the current runner. Do not add a paid client in this build.

## Limits

The rules are line and pattern checks, not a full language parser. Role changes apply to server actions immediately. The middleware cookie still carries the previous role until the next sign-in. Plan prices describe the product. This desk does not charge a card.

## License

MIT. See `LICENSE`.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
