# Codewarden

Codewarden is an AI Code Review and Auto-Fix Agent for pasted snippets. A developer queues a review. A deterministic rule runner writes findings and a unified diff. Accepting or rejecting the patch changes a status only. The snippet is not rewritten and it is not executed.

A `CODE_REVIEW` job is the seam for a future model. No paid API is called.

Website: https://imrandev.bd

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
