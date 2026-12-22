# Chosen School Website — Roadmap

**Document status:** Approved
**Version:** 2.0
**Date:** 24 October 2026
**Approved by:** project owner, 24 October 2026 · **Revised:** 29 October 2026 (S13/S15 storage provider)
**Companions:** `PRD.md`, `TEST_PLAN.md`, `INTEGRATIONS.md`, `ENVIRONMENT_VARIABLES.md`, `DECISIONS.md`

> Delivery is cut into small, testable slices. Each slice ends with something that can be
> demonstrated or verified, not with "the model is written". The spine of the product — a parent
> submits an application and an administrator sees it — is completed before any secondary feature
> is polished.

---

## 1. Slice format

Every slice states the same eleven things:

| Field | Meaning |
|---|---|
| **Outcome** | What exists at the end, in user-visible or verifiable terms |
| **Covers** | Requirement IDs from `PRD.md` |
| **Depends on** | Slices, decisions, and integrations that must already be true |
| **Touches** | Files or components likely to change |
| **Setup** | Accounts, credentials, environment variables |
| **AI work / Owner action** | What I do; what only you can do |
| **Approach** | The implementation shape |
| **Acceptance** | Observable conditions that mean it is finished |
| **Verify** | Test IDs from `TEST_PLAN.md` |
| **Risks / rollback** | What can go wrong, and how to back out |
| **DoD** | The definition of done for that slice |

## 2. Sequencing rules

1. **Core spine first.** Submission → storage → admin visibility is closed before anything
   secondary. A school can use that loop even if the gallery is empty.
2. **Decisions before features.** No slice starts while a decision it depends on is open. The
   one place this looks violated is §5, and it is addressed there explicitly.
3. **Build against interfaces.** Storage sits behind an adapter with a local implementation, so
   the product is fully testable before any account exists.
4. **De-risk the unknown early.** The cross-origin authentication question is the largest
   technical unknown in the project. It is tested in **S07**, which runs as soon as accounts
   exist — in parallel with local work, not at the end.
5. **A slice is done when its verification has run.** Code existing is not completion.

## 3. Slice map

| # | Slice | Depends on | Needs an account? |
|---|---|---|---|
| S00 | Repository foundation | — | No |
| S01 | API skeleton, config validation, health | S00 | No |
| S02 | Data layer, models, synthetic seed | S01 | No |
| S03 | Admission submission API | S02 | No |
| S04 | Admission form UI — first end-to-end | S03 | No |
| S05 | Administrator authentication | S02 | No (local only) |
| S06 | Admin application list and detail — **core loop closed** | S04, S05 | No |
| **S07** | **Deployed-domain spike (T1/T2/T3)** | S01, accounts | **Yes — run in parallel** |
| S08 | Photo upload via storage adapter | S06 | No |
| S09 | Trash, restore, permanent delete | S08 | No |
| S10 | Edit with revision history | S06 | No |
| S11 | PDF export | S06 | No |
| S12 | Enquiries and visit requests | S06 | No |
| S13 | Swap storage to Supabase Storage | S08, Supabase project | Yes |
| S14 | Production deployment | S05, S07, S13, all accounts | Yes |
| S15 | Backups and restore drill | S14, Atlas + Supabase backup project | Yes |
| S16 | Announcements and events | S06 | No |
| S17 | Gallery | S08, S13 | Partly |
| S18 | FAQs, testimonials, settings | S06 | No — **done** |
| S19 | School information content | S18 | No — **done** |
| S20 | Accessibility, responsive, Stage 1 gate | S14, **S15**, S16–S19, **S21** | Yes — accessibility and responsive **done**; Stage 1 **not met** |
| S21 | Admin dashboard | S12, S16 | No — **done** |

**Progress (11 Dec 2026):** S00–S06, S08–S13, S16–S19 and S21 complete. **S07** checks are folded into S14.
**S14 in progress**: deployed; T3 passed at `TRUST_PROXY_HOPS=4`; T1 (Safari) is owner-run.
**S15 deferred** (ADR-036). **S20**: the accessibility and responsive work is done (11 Dec); the
Stage 1 checklist was run and is **not met** — see the S20 note for what is open and whose it is.
**21 Dec 2026: the owner chose to go live with real applications (ADR-040, superseding ADR-039)**, with a privacy page and deletion once used (ADR-040, ADR-041), Nursery 1 and 2 added (ADR-042), and the school's content loadable with `load-content`. The Stage 2 gate is waived, not met. The testimonial form is live with **draft** consent wording (ADR-038); the

**22 Dec 2026: public site redesign (ADR-043, "Style A, warm and friendly")**, chosen by the owner from two designs. Every public page restyled; the home page gained live news, events and gallery photos. Photo slots remain until the school supplies photographs. Verified locally: 72 client tests, axe clean at 360 and 1280 px, production build under the real CSP. **Not yet deployed.**
school should confirm it (D-07).

**Gap found and closed 10 December 2026:** the admin **dashboard** (FR-017, API_SPEC §4.1, DESIGN
§6.2) was not assigned to any slice; S12 and S16 had deferred their dashboard pieces to it. It is now
**S21**, numbered last so no existing slice is renumbered, and built before S20, which depends on
it. **S21 is complete**; the next slice is **S20**.

---

## 4. What can proceed while an account is pending

This is the practical answer to "I haven't created the Atlas/Vercel/Render/Supabase accounts
yet."

**Fully unblocked — no account, no credential, no spend:**

S00 · S01 · S02 · S03 · S04 · S05 · S06 · S08 · S09 · S10 · S11 · S12 · S16 · S18 · S21 · S20 (local part)

These run against a local `mongod` and a local filesystem storage driver. That is the entire core
product. If every provider account were delayed by a month, **S00–S12 would still be complete and
demonstrable on a laptop.**

**Blocked on accounts, in priority order:**

| Blocked slice | Blocked by | Why it cannot be mocked |
|---|---|---|
| **S07** | Vercel + Render + Atlas | The cookie/ proxy/ IP behaviour only exists on the real domains |
| S13 | Supabase Storage | The client, the bucket access rules and the 7-day pause are what is being tested |
| S14 | All four | Nothing to deploy to |
| S15 | Atlas + Supabase backup project | A restore drill against a stub proves the stub works |
| S17 (real images) | Supabase Storage | Local driver covers the behaviour, not the bucket |

**Blocked on a decision, not an account:** none. Q13 was resolved on 24 October 2026 (ADR-030),
which unblocked S19.

---

## 5. The one place ordering is a judgement call

`S05` builds authentication **before** `S07` verifies that cross-origin cookies work. Strictly,
the verification should come first.

It is scheduled this way because the *decision* is already made (ADR-015, ADR-016) and only its
*verification* is pending — and blocking all admin work on an account you have not created yet
would idle weeks of progress.

The risk is contained deliberately: the cookie strategy lives in **one module**
(`server/src/lib/session-cookie.ts`). It does not touch the authorization logic, the models, or
the UI.

**If T1 fails, work stops.** No fallback is applied, and no security attribute is relaxed to make
the cookie work. The options in `ARCHITECTURE.md` §5.4 are presented to the project owner for a
decision, and implementation does not resume on the authentication path until that decision is
made. Removing `Secure`, dropping `HttpOnly`, widening CORS, or moving the session token to
`localStorage` are explicitly not permitted responses.

**If you would rather not carry this risk at all, say so and I will move S07 to the front** — the
cost is that no admin work starts until the accounts exist.

---

## 6. Critical path

```
S00 → S01 → S02 → S03 → S04 → S06 → S08 → S13 → S14 → S15
                      ↘ S05 ↗        ↘ S09, S10, S11, S12
                                        ↘ S16 → S17 → S18 → S19 → S21 → S20

S07 ══ parallel, as soon as accounts exist ══ feeds S14
```

Longest chain: **S00 → S06** (the core loop), then **S14** once accounts exist.
Highest risk: **S07**, which can invalidate the cookie design.
**S20 requires S15**, so a completed restore drill is part of reaching Stage 1, not an optional
extra. No slice is currently blocked on an open decision.

---

## 7. Slices

### S00 — Repository foundation
**Status:** Complete — 28 October 2026
**Outcome** — A clean clone installs, builds, lints, type-checks and tests. No product behaviour.
**Covers** — none directly; prerequisite for everything.
**Depends on** — nothing.
**Touches** — `git init`; `client/` and `server/` package files, strict `tsconfig`, ESLint, Vitest; root scripts; `AGENTS.md` §5.
**Setup** — None. No accounts.
**AI work** — Scaffold both apps with one passing test each; run every command before recording it.
**Owner action** — Create the GitHub remote when convenient; a local repository is enough to start.
**Approach** — Two npm workspaces, no monorepo tool. Root scripts fan out: `dev`, `build`, `lint`, `typecheck`, `test`.
**Acceptance** — `npm ci && npm run build && npm run lint && npm run typecheck && npm test` all exit 0 from a clean clone.
**Verify** — The commands themselves, plus `git check-ignore -v .env`.
**Risks / rollback** — Over-scaffolding. Keep only what makes those five commands real.
**DoD** — `AGENTS.md` §5 lists six verified commands with the date.

**Completion note (28 Oct 2026).** Five of the six commands verified. `npm ci` could not be run on
this machine — the environment's bulk-delete guard aborted it and the partial deletion had to be
repaired with `npm install`. `npm ci --dry-run` resolves the lockfile cleanly; it still needs
confirming on CI or a clean machine. TypeScript is pinned to 6.0.3 because `typescript-eslint`
requires `<6.1.0`; jsdom and Testing Library were deliberately left out until S04 needs them.

### S01 — API skeleton, configuration, health
**Status:** Complete — 31 October 2026
**Outcome** — The API starts, refuses to start on bad configuration, and reports health honestly.
**Covers** — FR-040.
**Depends on** — S00.
**Touches** — `server/src/app.ts`, `config.ts`, `db.ts`, `middleware/error.ts`, `routes/health.ts`.
**Setup** — Local `mongod` or `mongodb-memory-server`. `NODE_ENV`, `PORT`, `MONGODB_URI`, `LOG_LEVEL`.
**AI work** — App wiring, error envelope per `API_SPEC.md` §1.4, boot-time validation per `ENVIRONMENT_VARIABLES.md` §10, request logging with redaction.
**Owner action** — None.
**Approach** — Validate configuration before binding the port; exit non-zero naming the variable. Health returns `ok` or `503` with no internals.
**Acceptance** — Health `200` with a database, `503` without; a missing variable prevents boot with a message naming it; no host or database name in any response.
**Verify** — API-P01, API-P02, SEC-07, SEC-09.
**Risks / rollback** — None material; the app is empty.
**DoD** — Both health states observed and recorded.

**Completion note (31 Oct 2026).** The `503` path, the boot-time configuration failure and the
error envelope were observed against a running process. The `200` path is **not** verified on this
machine: `mongodb-memory-server` could not obtain a `mongod` binary (its download stalled and left
a corrupt 497 MB partial), so `db.integration.test.ts` is opt-in via `RUN_DB_TESTS=1`. Graceful
shutdown is implemented but unobserved — Windows `taskkill` does not deliver a POSIX signal.
Both should be confirmed on CI or Linux before S02 is called done.

### S02 — Data layer, models, synthetic seed
**Status:** Complete — 2 November 2026
**Outcome** — Mongoose models with real validation and indexes, and a seed script of fake records.
**Covers** — FR-007 to FR-013 (data side), FR-034 (placement options).
**Depends on** — S01.
**Touches** — `server/src/models/*.ts` (applications, settings, admins, sessions), `scripts/seed.ts`.
**Setup** — Local database only.
**AI work** — Schemas per `DATA_MODEL.md` §2–§4, §12 and §13; `search` derivation hook; indexes; `gender` enum `male | female` (ADR-031); seed with obviously fake names.
**Owner action** — None. **D-01 and D-02 were approved on 24 October 2026** (ADR-031), so the field list and gender values are settled. School-supplied class lists and session names are still not needed — the seed uses placeholders marked as such.
**Approach** — One model at a time with its tests. Indexes declared in the schema; `autoIndex` disabled and a separate sync script.
**Acceptance** — Invalid documents rejected; a `gender` value outside `male | female` rejected; `search` populated automatically; list query sorts without an in-memory sort.
**Verify** — DB-01, DB-05, DB-07, DB-08, DB-11, DB-12.
**Risks / rollback** — Modelling too much too early. Only `applications`, `settings`, `admins`, `sessions` are needed now; the rest arrive with their slices.
**DoD** — Seed produces 20 fake applications that render in a raw query.

**Completion note (2 Nov 2026).** Four models built: `applications`, `settings`, `admins`,
`sessions`, with `lib/phone.ts` for normalisation and two scripts — `seed` and `sync-indexes`.
`autoIndex` is off on every schema (AGENTS.md §8); indexes exist only when `sync-indexes` is run.

**All six verification IDs were run against a real `mongod` 6.0.14**, not a mock: DB-01, DB-05,
DB-07, DB-08, DB-11 and the DoD. The seed was executed twice — second run reported
`removed: 20, created: 20, withSearch: 20`, so it is idempotent and only ever deletes rows whose
surname starts with `TEST-`.

**DB-12 was not covered and is deferred.** It asserts that an `event` block on `kind:
"announcement"` is rejected, which requires the `announcements` model — out of scope here, since
S02 deliberately builds only the four collections its slices need. DB-12 moves to the
announcements slice.

**One behaviour worth remembering:** `validateSync()` does **not** run middleware, so the
`pre('validate')` hook that derives `search` only fires on `validate()` or `save()`. Tests that
assert derived fields must use the async form.

### S03 — Admission submission API
**Status:** Complete — 2 November 2026
**Outcome** — A valid submission is persisted; an invalid one is rejected field by field.
**Covers** — FR-007 to FR-011, FR-013.
**Depends on** — S02.
**Touches** — `server/src/routes/public/applications.ts`, `services/admissions.ts`, Zod schemas.
**Setup** — None.
**AI work** — Endpoint, Zod + Mongoose validation, class/session checks against `settings`, server-set `submittedAt` and `signedAt`.
**Owner action** — None.
**Approach** — Reject immutable-field attempts rather than ignoring them. Return `id` only; never echo the record.
**Acceptance** — Valid → `201`; wrong-section class → `422` on the right field; client-supplied `submittedAt` ignored; response contains no personal data.
**Verify** — API-P07 to P11, API-P14, API-P15.
**Risks / rollback** — Validation duplicated in two places drifting apart. Keep Zod as the boundary and Mongoose as the backstop, and test both.
**DoD** — A record submitted by `curl` appears in the database with correct derived fields.

**Completion note (2 Nov 2026).** `POST /api/v1/public/applications` implemented with a Zod boundary
(`schemas/admission.ts`), a service (`services/admissions.ts`) and a thin route. All seven
verification IDs pass against a real `mongod`: API-P07 to P11, P14, P15. The DoD was also performed
literally — a `curl` submission landed with `search.studentName` and `search.guardianPhone` derived,
the phone normalised from `0803 555 1234` to `08035551234`, and `signedAt`/`submittedAt` set by the
server.

**A contradiction in the planning documents, and how it was resolved.** This slice's *Approach* line
says "reject immutable-field attempts rather than ignoring them", but API_SPEC §2.6 says those
fields are "stripped, not honoured", TEST_PLAN API-P08 expects the submission to **succeed** with
the values ignored, and this slice's own acceptance criterion says "client-supplied `submittedAt`
ignored". Three sources against one, so the implementation strips: server-owned fields are absent
from the Zod schema and cannot be supplied at all. If rejecting is actually wanted, it is a one-line
change to `.strict()` — but the acceptance criterion would need to change with it.

**Not in this slice:** the photo. `API_SPEC` §2.6 describes a multipart body, but photo handling is
S08. S03 accepts `application/json` only, which matches API-P07 ("valid, no photo").

**Missing settings returns 503, not 422.** Without the settings document there are no class or
session lists, so no submission can be validated. Blaming the parent's form for an unconfigured
server would be wrong.

**Correction (20 Nov 2026) — abuse controls were missing.** `API_SPEC` §1.8 and §2 require every
public write to be origin-checked and rate-limited; `POST /public/applications` had neither. Its
code comment deferred rate limiting to "S09", which became the Trash slice, so it was never built.
Now: origin and `Sec-Fetch-Site` check, then 5 per hour per IP, both **before** the body is parsed
so a refused request never buffers an upload. The same change added the two missing admin limits
(20 PDF exports and 600 requests per hour per session) and made the limiter a single atomic
operation (DATA_MODEL §13a). Tests: `middleware/rate-limit.test.ts` and
`routes/public/applications.origin.test.ts` run on every `npm test`;
`middleware/rate-limit.db.test.ts` (parallel burst, window reset, per-IP, PDF limit) needs
`RUN_DB_TESTS=1`. **Run 21 November 2026: all pass**, including 20 parallel attempts admitting
exactly 5.

**Open concern for the owner:** many Nigerian mobile networks put large numbers of users behind
one shared IP (carrier-grade NAT). At 5 per hour per IP, parents on the same network could block
each other. The number is the approved one and is unchanged; it should be watched in S14/T3.

### S04 — Admission form UI — first end-to-end
**Status:** Complete — 2 November 2026 · corrected 3 November 2026 (see below)
**Outcome** — **A parent can complete the form and see the exact success message.** The product's first user-visible promise is kept.
**Covers** — FR-005, FR-007 to FR-013.
**Depends on** — S03.
**Touches** — `client/src/pages/Admissions.tsx`, form components, validation summary, `lib/api.ts`.
**Setup** — Vite dev proxy so `/api/v1` reaches the local API.
**AI work** — Grouped single-page form; client validation mirroring the server; error summary; preserve input on failure; success only on `201`.
**Owner action** — None.
**Approach** — Section choice drives the class list. Submit disabled while in flight. The exact string from `PRD.md` is asserted in a test, not typed twice.
**Acceptance** — Submitting a valid form shows *"Your admission application has been submitted successfully."*; a server error shows a failure with data retained; the record exists in the database.
**Verify** — E2E-02, E2E-03; API-P12-adjacent client tests.
**Risks / rollback** — The form drifting from the API contract. One Zod schema shared by reference, not duplicated by hand.
**DoD** — Recorded browser run from empty form to confirmation, and the row visible in the database.

**Correction (3 Nov 2026).** Two defects found after the first implementation.

*The class dropdown was empty.* The list lived in `settings.placement`, and the public
`GET /public/placement-options` returned **503 until a settings document had been seeded** — so a
parent on a fresh deployment saw "we could not load the list of classes" and an empty select. The
approved class list is now fixed school configuration in `server/src/config/school.ts`: eight
primary classes (PG, KG1, KG2, Basic 1–5; **Nursery 1 and 2 added after KG2 by ADR-042, 21 Dec 2026**) and six secondary (JSS1–JSS3, SS1–SS3), in the school's
order. The endpoint no longer touches the database for classes, and validation reads the same
constant, so the frontend and backend cannot disagree. **No seeding is required for the form to
work.**

*The academic session was asked of the parent.* It is now administrator-controlled: the field is
gone from the parent form, absent from the Zod schema, and the server assigns it from
`settings.placement.currentSession`, falling back to `DEFAULT_ACADEMIC_SESSION` when unset. A
parent-supplied value is dropped at the boundary and could not be honoured if it were not.

**Known gap:** there is no admin screen to change `currentSession` yet. Until that arrives, moving
the session on means editing the constant or the settings document. Recorded in
`ARCHITECTURE.md` §15.

### S05 — Administrator authentication
**Status:** Complete — 3 November 2026
**Outcome** — Only an authenticated administrator reaches admin routes; sessions expire and revoke.
**Covers** — FR-014 to FR-016, FR-036.
**Depends on** — S02.
**Touches** — `server/src/routes/auth.ts`, `lib/session-cookie.ts`, `lib/password.ts`, `middleware/auth.ts`, `middleware/csrf.ts`, `middleware/rate-limit.ts`, `scripts/provision-admin.ts`.
**Setup** — `APP_ORIGIN`, `SESSION_COOKIE_NAME`, `TRUST_PROXY_HOPS=0` locally.
**AI work** — Argon2id; session rows with hashed tokens; `__Host-` cookie; origin + CSRF checks; Atlas-backed rate limits; login/logout/session endpoints; audit entries.
**Owner action** — Run the provisioning script locally and choose the admin password yourself. Do not send it to me.
**Approach** — Middleware on the router, not per handler. Expiry checked on every request, never delegated to the TTL index.
**Acceptance** — No cookie → `401`; expired → `401 SESSION_EXPIRED`; missing CSRF → `403`; five failures → `429`; logout invalidates immediately.
**Verify** — API-A01 to A05; unit tests for hashing, CSRF and token comparison.
**Risks / rollback** — **The cookie design is unverified until S07.** Isolated in one module so a failure is a localised change.
**DoD** — Login, navigate to a protected route, log out, and confirm the cookie no longer works.

**Completion note (3 Nov 2026).** `POST /auth/login`, `POST /auth/logout`, `GET /auth/session`
implemented with Argon2id (`@node-rs/argon2`, prebuilt — no node-gyp, so SECURITY A-06 does not
apply), session rows holding only a SHA-256 of the token, a `__Host-` cookie, origin + CSRF
checks, and Atlas-backed rate limiting.

**All five acceptance criteria were observed against a running server**, not only in tests:
`401` without a cookie, `401 SESSION_EXPIRED` past either limit, `403` without a CSRF token,
`429` with `Retry-After: 900` on the sixth failure, and logout invalidating the cookie
immediately. The DoD was performed literally with `curl`: login → `/auth/session` `200` →
logout `204` → the same cookie `401`.

**Two decisions taken during the slice.**
- *Rate-limit storage.* `ARCHITECTURE` §7.5 required Atlas but no collection existed. Added
  `ratelimits` with ADR-033, updating `DATA_MODEL.md` first as AGENTS.md §8 requires.
- *CSRF token.* Storing it — even hashed — would make `GET /auth/session` unable to return it,
  which API_SPEC §3.3 requires. It is derived: `HMAC-SHA256(sessionToken, "csrf-v1")`. Nothing is
  stored, and another origin cannot derive it because it cannot read the `HttpOnly` cookie.

**Login is origin-checked but not token-checked.** There is no session at login time, so there is
no token to compare; the origin check is what prevents login CSRF.

**Owner action outstanding:** the administrator account does not exist yet. Run
`ADMIN_EMAIL=... npm run provision-admin --workspace server` and type the password yourself.
Nothing in this slice creates an account, and there is no HTTP registration path by design.

### S06 — Admin application list and detail — core loop closed
**Status:** Complete — 3 November 2026
**Outcome** — **An administrator signs in and sees the application a parent just submitted.** The product's central promise works end to end.
**Covers** — FR-017 to FR-019, FR-036, FR-037.
**Depends on** — S04, S05.
**Touches** — `server/src/routes/admin/applications.ts`, `client/src/pages/admin/Applications*`, list and detail views.
**Setup** — None.
**AI work** — Paginated list with search, filters and whitelisted sort; fixed projections; detail view; loading, empty, no-results and error states.
**Owner action** — None.
**Approach** — `healthInformation` never in a list projection. Search on prefix-anchored name or exact phone, both indexed.
**Acceptance** — Submitted record appears without a refresh; search by surname and by phone both work; `healthInformation` absent from list responses; sort and page size validated.
**Verify** — API-A06 to A10; S-01 to S-04; E2E-04.
**Risks / rollback** — A whole-document return leaking a field. Enforced by an explicit projection and asserted in a test.
**DoD** — Recorded walkthrough: submit in one browser, sign in, find the record.

**Completion note (3 Nov 2026).** `GET /admin/applications` and `GET /admin/applications/:id`
behind the session guard at the mount point, plus the admin sign-in, list and detail screens.
All ten verification IDs pass: API-A06 to A10 (projection, both search forms, sort and page-size
rejection) and S-01 to S-04 (combined filters, empty result, both sort directions, pagination
without duplicates).

**The DoD was performed end to end in a browser**, driven over the DevTools protocol: a parent
submitted an application, the administrator signed in and was redirected to the list, the record
appeared at the top, search by surname returned exactly one application, search by phone found the
same record, and the detail view rendered all sections including the sensitive block.

**A documentation inconsistency, resolved by the roadmap itself.** This slice's `Verify` line
lists **E2E-04**, which reads "admin signs in, views application, **edits, saves**". Editing is
**S10 — Edit with revision history**, whose `Touches` explicitly names the `PATCH` handler and
revision logic. S06's own `AI work` mentions only list, filters, projections and detail states.
The read-only half of E2E-04 is covered here; the edit half moves to S10, and E2E-04 should be
re-read as an S10 test.

**Deliberately not built:** edit, trash, restore, permanent delete, photo streaming and PDF. Each
has its own slice (S08–S11). There is no disabled edit button, because a control with no endpoint
behind it implies a broken feature rather than an absent one.

### S07 — Deployed-domain spike — ⚠ needs accounts
**Outcome** — Proof, or disproof, that the session cookie works across the real Vercel and Render domains.
**Covers** — FR-014, FR-036.
**Depends on** — S01, and Vercel + Render + Atlas accounts.
**Touches** — Throwaway deployment: one page, one endpoint that sets a cookie, `vercel.json` rewrite.
**Setup** — `MONGODB_URI`, `APP_ORIGIN`, `TRUST_PROXY_HOPS`, `SESSION_COOKIE_NAME`.
**AI work** — Deploy the spike, run T1 to T4, record actual results and timings in `INTEGRATIONS.md` §7.
**Owner action** — Create the three accounts and set the variables. This is the gate.
**Approach** — Deliberately not the real app. Smallest possible surface that answers the question.
**Acceptance** — Cookie attributed to the Vercel origin and accepted in **Safari and iOS Safari**; cold-start latency measured; client IP correct in rate-limit records; no CORS header needed.
**Verify** — T1, T2, T3, T4.
**Risks / rollback** — If T1 fails, the cookie strategy changes (ADR-016) and `SESSION_COOKIE_NAME` may lose the `__Host-` prefix. Record the failure and the decision; do not quietly relax `Secure`.
**DoD** — Results table filled in with real numbers, pass or fail, and a recorded decision if it fails.

**Status 3 Nov 2026 — BLOCKED at the gate. Nothing deployed, nothing verified.**
No Vercel or Render account exists, so T1 to T4 cannot run. The rewrite itself is already written
(`client/vercel.json` → `chosen-school.onrender.com`); what is missing is the deployment and the
Safari devices.

Two findings from the preparation work, both worth acting on:

**1. `server/.env` is a production configuration being used for local development.** It holds
`NODE_ENV=production`, `PORT=10000`, a `mongodb+srv://` Atlas URI and an `https` `APP_ORIGIN` that
is not localhost. Consequences: `npm run dev:server` runs the app in production mode against the
**production database**, and every mutating request from `http://localhost:5173` is rejected by the
origin check with `403`. Local administrator sign-in therefore cannot work with the current file,
and the `provision-admin` guard refuses for the same reason. A separate local configuration (or an
explicit inline override) is needed before admin work can be exercised locally. This is a workflow
defect, not a code defect — but it will be hit by anyone who tries.

**2. A `__Host-` cookie is accepted over plain `http://localhost` in Chromium.** Verified in a real
browser: the cookie was stored with `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, domain
`localhost`, and the following authenticated request returned `200`. So local development does not
need to drop the prefix or relax `Secure` — the suspected blocker for using the production cookie
name locally does not exist. This does **not** answer T1, which is about the Vercel origin over
https and about Safari; it only removes a false obstacle.

**Decision still open:** whether to deploy the throwaway spike as written above, or deploy the real
application (which now contains working authentication) and run T1 to T4 against it. The second is
closer to the real system and needs no extra surface; the first isolates a cookie failure from an
application failure.

### S08 — Photo upload via storage adapter
**Status:** Complete — 3 November 2026
**Outcome** — An optional photograph is accepted safely, stored privately, and visible only to the administrator.
**Covers** — FR-012, FR-019.
**Depends on** — S06.
**Touches** — `server/src/lib/storage/*` (interface + local driver), `services/uploads.ts`, multipart handling, photo route.
**Setup** — None; local driver writes outside the web root.
**AI work** — Magic-byte check, 5 MB cap, SVG and animation rejection, `sharp` re-encode to WebP, EXIF strip, UUID keys, authenticated streaming with `no-store`.
**Owner action** — None.
**Approach** — The adapter is the point: Supabase later implements the same interface, so S13 changes one file.
**Acceptance** — Polyglot and SVG rejected; EXIF and GPS absent from output; oversized rejected; unauthenticated access denied; no presigned URL anywhere.
**Verify** — F-01 to F-09, F-10 (local equivalent).
**Risks / rollback** — Native `sharp` build failure. Pin the version; if it will not build on the target, that is an S14 blocker to raise, not to work around.
**DoD** — Upload a JPEG with GPS data, then confirm the stored file has neither EXIF nor GPS.

**Completion note (3 Nov 2026).** The storage interface (`lib/storage/`) has one local driver writing
to `server/.storage`, outside any served directory. Uploads are validated by magic bytes, re-encoded
to WebP by `sharp`, and stored under a UUID key. `GET /admin/applications/:id/photo` streams the file
with `private, no-store` and `nosniff`; there is no presigned URL and no redirect anywhere.

**`sharp` 0.35.5 (libvips 8.18.7) installed from prebuilt binaries** — no node-gyp, so the risk
recorded for this slice did not materialise. That closes the S14 build question for image
processing, though it is still unproven on Render's image.

**The DoD was performed literally.** A JPEG carrying a GPS block and a copyright marker was posted
to the real endpoint; the file that appeared on disk was WebP, 900×700, with **no EXIF**, no GPS
strings anywhere in the bytes, and a UUID filename. 1222 bytes from a 4747-byte original.

**Verification:** F-01 to F-10 pass — polyglot and SVG rejected `415`, oversized rejected `413`,
animated GIF rejected, EXIF and GPS stripped, a 3200 px image downscaled to ≤1600, unauthenticated
photo access `401`, distinct keys for repeat filenames.

**One contract detail the spec left open:** API_SPEC §2.6 described the photo as a "multipart part"
without naming the fields. The multipart body is now `payload` (the JSON, as a string) plus `photo`
(the file). The JSON path is unchanged, so a submission without a photo is byte-for-byte as before.

### S09 — Trash, restore, permanent delete
**Status:** Complete — 3 November 2026
**Outcome** — Records can be removed recoverably, and deleted irreversibly only with explicit confirmation.
**Covers** — FR-021, FR-022.
**Depends on** — S08.
**Touches** — `routes/admin/applications.ts`, `services/trash.ts`, Trash view.
**Setup** — None.
**AI work** — Soft delete, restore, permanent delete with `confirm` value, audit entry, object deletion in the defined order.
**Owner action** — None.
**Approach** — Object first, then document, then audit. If the object delete fails, abort and leave the record.
**Acceptance** — Trashed records leave the list and appear in Trash; restore preserves `submittedAt`; wrong `confirm` value rejected; permanent delete removes the photo and writes an audit entry.
**Verify** — API-A14 to A18, F-14, E2E-07, E2E-08.
**Risks / rollback** — Orphaned photo if the order is reversed. The order is the control; test it.
**DoD** — Delete a record with a photo and confirm neither the document nor the object remains.

**Completion note (3 Nov 2026).** Soft delete, restore, permanent delete and a Trash view. The
ordering rule from DATA_MODEL §4.6 is enforced in one place (`services/trash.ts`): object, then
document, then audit.

**The DoD was performed with real files.** A record with a photo was uploaded, trashed, then
permanently deleted. Afterwards: **0 documents** in the collection, **0 files** on disk, and one
`application.permanently_deleted` audit entry whose `targetId` matched and whose `meta.hadPhoto`
was true. The audit entry carries no name, no health information and no address.

**API-A18 was proven by making storage fail**, not by reading the code: with `remove` rejecting,
the endpoint returns `500` and the document is still present. That is the whole reason the order
matters — a failure at that step loses nothing and can be retried.

**Two additions beyond the letter of the spec, both narrowing:**
- A record must be in the Trash before it can be permanently deleted. Deleting a live record would
  skip the recoverable step entirely; the attempt returns `409`.
- CSRF and origin checks are now applied to **every** admin mutation at the router mount, not
  per-route. Until this slice the admin router had none, because it had no mutations. A route added
  later cannot now be born unprotected.

### S10 — Edit with revision history
**Status:** Complete — 3 November 2026
**Outcome** — An administrator can correct an application, and the change is attributable and traceable.
**Covers** — FR-019, FR-020.
**Depends on** — S06.
**Touches** — `PATCH` handler, revision logic, edit form.
**Setup** — None.
**AI work** — Partial update, immutable-field rejection, revision entry with `changedFields`, before and after; bounded to 50.
**Owner action** — None.
**Approach** — A no-op edit writes no revision, so history stays meaningful.
**Acceptance** — Only changed fields recorded; no-op produces no entry; attempt to set `submittedAt` rejected; history visible in the detail view.
**Verify** — API-A11 to A13; DB-10.
**Risks / rollback** — Unbounded array growth. Cap at 50 and test the cap.
**DoD** — Edit two fields, confirm the revision lists exactly those two.

**Completion note (3 Nov 2026).** `PATCH /admin/applications/:id` with partial updates, immutable
fields rejected rather than ignored, and a revision carrying only the leaves that moved.

**The DoD was performed live:** changing `student.surname` and `guardian.phone` produced one
revision whose `changedFields` was exactly those two, with `before` and `after` holding only them.

**Comparison runs after Mongoose applies its setters.** That is what makes a phone number typed
`0803 123 4567` against a stored `08031234567` correctly count as *no change* — comparing raw input
to stored output would have invented a revision on every save and made the history worthless.

**Two checks the spec did not spell out but the model requires:**
- *The section/class pair.* A PATCH may change one or the other, so the service validates the
  **effective** pair after merging and reports against `placement.classApplyingFor`. Changing the
  section alone to one that does not offer the stored class is `422`.
- *Trashed records are not editable* (`409`). Editing something queued for deletion is a way to
  lose the work when it is purged.

**Cap:** the 51st edit drops the oldest revision rather than failing. Tested by seeding 50 and
editing once — the array stays at 50, the newest entry is the edit, and the document stays well
under DB-10's 1 MB bound.

### S11 — PDF export
**Status:** Complete — 21 November 2026
**Outcome** — An application prints or exports as a clean PDF, singly or in bulk.
**Covers** — FR-020.
**Depends on** — S06.
**Touches** — `server/src/lib/pdf/*`, export routes, print layout.
**Setup** — None.
**AI work** — `pdfkit` template; single and bulk endpoints; 50-record cap; `no-store`; health information excluded from bulk.
**Owner action** — None.
**Approach** — Structured layout, not headless Chromium — Render's memory cannot support it.
**Acceptance** — Single PDF contains the record; bulk contains all selected and excludes health data; over 50 rejected, not truncated; unknown id → `404`.
**Verify** — API-A26, API-A27, S-05, S-06, E2E-05, E2E-06.
**Risks / rollback** — Layout drift from the web view. Accept it; the PDF is a fixed form, not a mirror of the UI.
**DoD** — Open both a single and a bulk PDF and confirm the content and the exclusion.

**Progress note (21 Nov 2026).** The code arrived early, inside the S10 commit (`37f48a5`), without
this slice being marked. What exists: `lib/pdf/application-pdf.ts` (`pdfkit`, health information
behind an explicit `includeHealth` parameter), `GET /admin/applications/:id/pdf` and
`GET /admin/applications/pdf?ids=` (50-id cap, unknown id → `404`, `no-store`), and export buttons
in the list and detail views. The 20-per-hour export limit from `API_SPEC` §1.8 was added on 20
November (see the S03 correction).

**Completion note (21 Nov 2026).** `routes/pdf.test.ts` (API-A26, API-A27, E2E-05, E2E-06, S-05)
and the builder tests (S-06, health excluded from bulk) pass with `RUN_DB_TESTS=1`.

**The DoD was performed against the running app**, using a throwaway local `mongod` and synthetic
records, never Atlas. Three applications were submitted through the public API, each with a marked
health note, one with a photograph. In the dashboard, *Export selected (3)* and the detail view's
*Export PDF* both returned `200` with no console errors. The same files were then fetched and read:

| File | Pages | Health note | Photo | Headers |
|---|---|---|---|---|
| Single (`application-TEST-Alpha-<id>.pdf`) | 1 | present | **embedded** | `application/pdf`, `attachment`, `no-store`, `nosniff` |
| Bulk (`applications-3.pdf`) | 3, one per record | **absent from all three** | none | same |

**Two defects found by doing it, both fixed in this slice:**
- *No PDF had ever carried a photograph.* Uploads are stored as WebP (S08); `pdfkit` embeds only
  JPEG and PNG, so `doc.image` threw and the corrupt-image guard swallowed the error. The existing
  tests only proved a *missing* photo did not break the file. Photos are now re-encoded to JPEG with
  `sharp` before drawing (`toPdfImage`), and a test asserts a WebP photo becomes an embedded image.
- *Every section heading after the first was drawn in the value column*, because `pdfkit` left its
  cursor there after the last row. Headings now take an explicit x, and a test checks each heading's
  position on the page.

Both new tests fail against the previous code and pass now.

**Bulk photographs — decided 22 Nov 2026 (ADR-034).** The bulk export now carries each record's
photograph, re-encoded at no more than 440 px. Health information stays out of bulk (ADR-026). New
DB tests in `routes/photo.test.ts` check that a bulk export of three records, two with photographs,
embeds exactly two images, and that a single export embeds one. The bulk test fails against the
previous route code.

### S12 — Enquiries and visit requests
**Status:** Complete — 22 November 2026
**Outcome** — Visitors can enquire and request a visit; the administrator manages both in separate inboxes.
**Covers** — FR-023 to FR-025.
**Depends on** — S06.
**Touches** — Public and admin routes, two models, two list views, contact page forms.
**Setup** — None.
**AI work** — Two public forms, two admin inboxes, status transitions, archive.
**Owner action** — None.
**Approach** — No `confirmed` state exists for visits, because the PRD does not have one and adding it would let the UI imply a booking.
**Acceptance** — Submission confirms receipt only; status changes persist; archived records are distinguishable from deleted; no route claims a visit is confirmed.
**Verify** — API-P13, E2E-04, and the visit-request wording check.
**Risks / rollback** — Copy implying confirmation. Assert the wording in a test.
**DoD** — Submit a visit request and confirm the page says it was received, not booked.

**Completion note (22 Nov 2026).** Two collections (`enquiries`, `visitrequests`) behind one
shared inbox service, public `POST` routes, admin list/detail/status/archive routes, a Contact page
with two separate forms, and two admin inboxes linked from the admin navigation.

**The DoD was performed against the running app** (local database, ADR-035, synthetic records).
An enquiry and a visit request were sent from `/contact`. Both returned `201`, and each form then
showed its own confirmation. The visit confirmation reads: *"Your visit request has been received.
This is not yet a confirmed visit — the school will contact you to confirm a time or suggest
another."* In the dashboard, the enquiry was marked Reviewed and archived. It left the active
inbox, appeared under Archived, and its status buttons were replaced by "Unarchive this record to
change its status". The visit request showed "Sat, 28 Nov 2026 at 10:30" and the notice *"This is
a request, not a booking."* At 375 px, the Contact page and both inboxes have no horizontal page
scroll.

**Verify:** API-P13 and the new API-P18–P20, API-A33–A38 (`schemas/inbox.test.ts`,
`routes/inbox.test.ts`), and E2E-15 at component level (`pages/Contact.test.tsx`), which asserts the
visit wording. The roadmap originally listed E2E-04 here; that ID is the admin edit flow, so the
traceability row in TEST_PLAN now points at the new IDs.

**Decisions made inside the spec, worth knowing:**
- `PATCH` is strict (extra keys → `422`), and archived records cannot change status (`409`), the
  same rule as trashed applications.
- `visitrequests` gained `statusUpdatedAt`, to match `enquiries` (DATA_MODEL §6). It is not
  personal data.
- The Contact page shows **no school address or phone yet**. DESIGN §4.8 says to show only
  school-approved details, and those arrive with the settings screen (S18).
- Found during the check: the admin nav (now longer) pushed "Sign out" off-screen on a phone, and
  `sr-only` table labels widened the page. Both were fixed.

**Not done:** the dashboard counts for new enquiries and visits needing follow-up (API_SPEC §4.1).
They belong with the dashboard, which does not exist yet.

### S13 — Swap storage to Supabase Storage — ⚠ needs a Supabase project
**Status:** Complete — 22 November 2026
**Outcome** — Files live in Supabase Storage; the local driver remains for tests.
**Covers** — FR-012, FR-030.
**Depends on** — S08, a Supabase project (I-05), and **D-13** if gallery publication is to keep its approved control.
**Touches** — `server/src/lib/storage/supabase.ts`, `INTEGRATIONS.md` §7.
**Setup** — `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, bucket names; two buckets.
**AI work** — Implement the interface against `@supabase/supabase-js`; verify private-bucket access; record results.
**Owner action** — Create the project and the two buckets, set per-bucket size and MIME limits, copy the URL and service-role key.
**Approach** — Selection by environment, not by branching in business code.
**Acceptance** — Upload and stream work against Supabase; the private bucket is unreachable without auth; the public bucket serves only gallery objects.
**Verify** — V-03, V-04, F-10 to F-14 against real buckets.
**Risks / rollback** — A private bucket configured public exposes children's photographs. Verify before any real upload.
**DoD** — V-03 and V-04 recorded with actual responses.

**Build notes (22 Nov 2026).**

*Built:*
- `lib/storage/supabase.ts`, the same interface as the local driver. Uploads, downloads through the
  **authenticated** endpoint only, and deletes. There is no public or signed URL anywhere.
- `lib/storage/config.ts`: `STORAGE_DRIVER=local|supabase`, chosen at boot by `configureStorage()`.
  No caller changed.
- Boot checks that name the mistake and the fix:
  - `local` is refused in production (Render's disk is wiped on deploy).
  - `SUPABASE_URL` must be the bare project URL.
  - The key must be a secret key. The publishable key or a legacy `anon` key is refused.
  - The two bucket names must differ.
  - `supabase` is refused in development unless `ALLOW_REMOTE_DEV_STORAGE=true` (ADR-035).
- `npm run verify-storage` performs V-03 and V-04 against the real buckets, and cleans up after itself.
- Tests (no network): driver request shape, `404` and `400 not_found` treated as missing, no key in
  any error message, unsafe keys refused before any request, and every config case.

*Deviation from this slice's text:* the driver uses Node's built-in `fetch`, not
`@supabase/supabase-js`. It makes three REST calls. The client library would add auth, realtime
and database packages that ADR-032 does not adopt, and AGENTS.md §6 forbids a dependency the
existing stack can replace. No new dependency was added.

*Was blocked, now resolved:* the first read-only check of `server/.env` found `SUPABASE_URL` set to
the `/rest/v1` database address, and `SUPABASE_SERVICE_ROLE_KEY` holding the **publishable** key.
With that key, Supabase showed no buckets at all. The owner corrected both the same day.

**DoD performed, 22 Nov 2026 — `npm run verify-storage` against the real buckets:**

| Check | Expected | Actual |
|---|---|---|
| `admissions-private` is private | `public: false` | `false` ✔ |
| `gallery-public` is public | `public: true` | `true` ✔ |
| V-03: private object via public URL, no key | never the file | `400` ✔ |
| V-03: private object via authenticated URL, no key | refused | `400` ✔ |
| V-03: private object with the secret key | bytes match | match ✔ |
| V-04: public object via public URL, no key | `200` + image | `200`, bytes match ✔ |
| Test objects deleted | gone | gone ✔ |

**End to end through the app on the private bucket.** This used the local database and Supabase
storage, with development's opt-in `ALLOW_REMOTE_DEV_STORAGE=true` for that one run, and a
synthetic 600×800 image:
- The submission with the photo returned `201`, stored as WebP 600×800.
- The admin photo stream returned `200`, `image/webp`, `Cache-Control: private, no-store`,
  `nosniff`.
- The same request without a session returned `401` (F-10).
- The single PDF returned `200` with 1 embedded image.
- Trash `200`, then permanent delete `204` (F-14).
- Afterwards, the record returned `404`, and listing the private bucket (root, `applications/`,
  `verification/`) showed **no objects**.

**Owner action, not blocking:** neither bucket has a file-size or file-type limit set. The server
enforces its own (5 MB, magic-byte check, WebP re-encode), so this would be a second line of
defence. Suggested values are in INTEGRATIONS I-05.

*Still open, not blocking S13:* **D-13** (gallery publication control) matters at S17, when the
public bucket is first written to.

### S14 — Production deployment — ⚠ needs all accounts
**Status:** In progress — deployed by the owner; checks partly done (22 November 2026). See the progress note below.
**Outcome** — The real system runs on Vercel, Render and Atlas.
**Covers** — FR-039 to FR-042.
**Depends on** — S05, S07, S13; all accounts; SG-01 answered.
**Touches** — `vercel.json`, Render service config, environment variables.
**Setup** — Full server variable set; `TRUST_PROXY_HOPS` set from S07's measurement.
**AI work** — Configure both services, run the deployed-domain suite, fix what breaks.
**Owner action** — Set variables in both dashboards; confirm the Vercel eligibility answer.
**Approach** — Deploy, then verify; do not assume the local result carries over.
**Acceptance** — Public pages load; submission persists; admin sign-in works in Safari; health honest; no CORS header.
**Verify** — T1 to T5, DEP-01 to DEP-10.
**Risks / rollback** — A failed deploy leaves the previous one live. Never deploy with real data before S15.
**DoD** — T1 to T5 recorded as passed on the real domains.

**Progress note (22 Nov 2026).** The owner deployed `client/` to Vercel (`chosenschool.vercel.app`)
and `server/` to Render (`chosen-school.onrender.com`). Both were serving commit `de08c66` (S12);
the client bundle hash matched a local build. Checked from outside, with no account access:

| Check | Result |
|---|---|
| Render `/api/v1/health` | `200 {"status":"ok"}` — Atlas reachable. HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options` present; no `X-Powered-By` |
| Vercel `/api/v1/health` (rewrite) | `200`, served by Render through the rewrite |
| **T4** — no CORS needed | **Pass.** No `Access-Control-Allow-Origin` anywhere; the app works same-origin |
| DEP-04 — errors | **Pass.** Unknown route returns the `NOT_FOUND` envelope with a request id; no stack, no path |
| DEP-07 — HTTPS | **Pass.** Vercel `308` and Render `301` to https |
| DEP-09 — health leaks nothing | **Pass** |
| Admin routes without a session | `401` (applications, enquiries) |
| SPA deep links (`/contact`, `/admin/login`, …) | `200` |
| **DEP-06** — headers on the site | **Failed, fixed in code:** Vercel sent only HSTS. `client/vercel.json` now sends a CSP plus `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. `vite preview` applies the same headers, and under them the built site was walked locally: home, admissions (class list), contact submit, sign-in, list, bulk PDF, inboxes. **No CSP violations** |
| **DEP-08** — `robots.txt` | **Failed, fixed in code:** it returned the app's HTML. `client/public/robots.txt` now disallows `/admin` and `/api/` |
| **T3** — client IP behind the proxy | **Failed at `2` and `3`; passed at `4`** (see below). At `2`: Six failed sign-ins through Vercel were counted against **six different Cloudflare addresses** (162.158.x, 104.22.x, 172.71.x), so the per-IP limit never triggered. A direct request to Render also resolved to Cloudflare. Forged `X-Forwarded-For` values were ignored (not spoofable at this depth). Cause: Render sits behind Cloudflare, so `TRUST_PROXY_HOPS=2` stops one hop short. **Effect: per-IP rate limits on login and on the public forms do not work in production.** Parents are not blocked by each other; rather, nobody is throttled |
| T1 — cookie in Safari / iOS | Not run: needs the owner's real sign-in |
| T2 — cold start | Not measured: needs 20 minutes idle. Warm responses took 2.5–3.8 s |
| T5 — Atlas behaviour | Connection works (health `ok`); the wrong-password and outage cases were not run |
| DEP-10 — uptime monitor | Not configured (I-08 is deferred) |

**Owner actions to finish S14:**
1. **Before pushing S13**, set on Render: `STORAGE_DRIVER=supabase`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` (the secret key), `SUPABASE_BUCKET_PRIVATE`,
   `SUPABASE_BUCKET_PUBLIC`. S13's boot check refuses to start without them, by design. **Until S13
   is live, production writes admission photos to Render's disk, which is wiped on every deploy and
   restart.**
2. Set `TRUST_PROXY_HOPS=3` on Render and redeploy, then T3 is re-run. If requests through Vercel
   then show a Vercel/AWS address rather than the visitor's, the value becomes `4`. Either way,
   requests sent straight to Render can still bypass the limit. A shared-secret check between
   Vercel and Render would close that; it is recorded as a follow-up, not done.
3. T1: sign in at `chosenschool.vercel.app` in desktop Safari and on an iPhone, and confirm the
   steps in TEST_PLAN §7.

**T3 — PASSED with `TRUST_PROXY_HOPS=4` (22 Nov 2026).** Through Vercel, the 5th failed sign-in
returned `429` with `Retry-After: 621`. The counter for the visitor's real ISP address (102.88.x)
reached 8: one direct request from the `3` run, six through Vercel, and one with a forged
`X-Forwarded-For`, which was counted against the real address, not the forged one. Per-IP limits
on login and on the public forms now work for real traffic. The direct-to-Render limitation below
still applies.

**T3 re-run with `TRUST_PROXY_HOPS=3` (22 Nov 2026).** The six failed sign-ins through Vercel were
counted against two **Vercel egress addresses** (63.183.x, 63.184.x), so the limit still did not
trigger. A direct request to Render was counted against the visitor's real ISP address
(102.88.x), and a forged `X-Forwarded-For` was ignored. So the Vercel route has one more hop than
the direct route: **the value for real traffic is `4`**. Owner to set `4`, then T3 is run a third
time; expected result: the 6th attempt through Vercel gets `429` and the key is the visitor's
address. **Known limitation at `4`:** a request sent straight to Render, bypassing Vercel, can put a
forged address in the position the server trusts and so dodge the per-IP limit. Closing that needs
Vercel to prove itself to Render (a shared secret header). That is recorded as a follow-up.

Also confirmed live after the redeploy: the CSP and other headers on the site (DEP-06), and
`robots.txt` (DEP-08). **Both pass.**

**Render build failure, fixed 22 Nov 2026.** Redeploying `ee4eda8` failed at `tsc`: `@types/multer`
(S08) and `@types/pdfkit` (S11) were devDependencies, which Render does not install. The local build
had passed because a local install includes them. Both are now dependencies. A clean copy
installed with `NODE_ENV=production` (no `vitest`, as on Render) then built `dist/` without errors.
`server/src/build-deps.test.ts` fails if any package the build imports, or its types, is a
devDependency. It was confirmed to fail against the old `package.json`.

**Found in passing:** the admin application detail page never displays the photograph. The API
streams it (S08), but no UI shows it. To fix in a later slice.

### S15 — Backups and restore drill — ⚠ needs Atlas + a Supabase backup project
**Status:** Deferred by the owner, 22 November 2026 (ADR-036). The site went live without backups, and the risk was accepted in writing.
**Outcome** — A documented, encrypted, off-site backup that has actually been restored once.
**Covers** — FR-039 to FR-041.
**Depends on** — S14.
**Touches** — `scripts/backup.*`, runbook in `docs/`.
**Setup** — `BACKUP_*` variables and the `age` key, all on your machine.
**AI work** — Backup script, encryption, upload, retention; write the runbook.
**Owner action** — Hold the `age` private key offline.
**Approach** — `mongodump` → `age` → upload to the backup project. The backup project's key never reaches Render.
**Acceptance** — Archive produced and encrypted; restore into a scratch cluster reproduces counts and checksums; runbook sufficient without my help.
**Verify** — B-01 to B-05; TEST_PLAN §10 drill.
**Risks / rollback** — A drill that passes only because the author was present. If a step was unwritten, the runbook is the defect.
**DoD** — Drill completed, timed, and written down.

### S16 — Announcements and events
**Status:** Complete — 22 November 2026
**Outcome** — The administrator publishes news and events; the public sees only published, unexpired content.
**Covers** — FR-026 to FR-029.
**Depends on** — S06.
**Touches** — Model, admin editor, public News & Events page with tabs.
**Setup** — None.
**AI work** — Draft/publish as separate actions, expiry, urgent flag, sanitised body, public visibility rule in one place.
**Owner action** — None for the build; real content later comes from the school.
**Approach** — Publication is a separate auditable action, which is what makes "no urgent bypass" structural.
**Acceptance** — Drafts never public; expired hidden; creating as published rejected; urgent changes presentation only.
**Verify** — API-P03, API-P04, API-A19 to A22, E2E-09, E2E-10.
**Risks / rollback** — Stored XSS via the body. Allowlist sanitiser and a CSP.
**DoD** — Publish, view publicly, let it expire, confirm it disappears.

**Completion note (22 Nov 2026).** Built:
- The `announcements` model (ADR-022): one collection, with a `kind` discriminator and the
  event-dates validator.
- The `categories` collection (ADR-024).
- Public `GET /public/announcements` and `/public/events`, with the single visibility rule in
  `publicVisibilityFilter`.
- Admin create/edit/publish/unpublish/delete, and category CRUD.
- A public **News & Events** page with accessible tabs.
- Admin list, editor and categories screens.
- **Share on WhatsApp** (FR-029): a `wa.me` link with prepared text. The admin picks the recipients
  and sends; nothing is sent automatically.

**The DoD was performed against the running app** (local database, synthetic content):
- A category was added. An announcement was written in the editor (bold via the toolbar), marked
  urgent, given that category and an expiry three minutes ahead, then saved and published.
- `/news` showed it with the Urgent label and category. The bold was stored and served as
  `<strong>` (the sanitiser normalises the browser's `<b>`).
- An event dated 4 December appeared under Upcoming events.
- At the expiry minute, `GET /public/announcements` returned `[]` and the page showed its empty
  state, while the event stayed.
- The admin list kept the item, marked **Expired**, with no share button.
- The event's WhatsApp link carried the title, date, plain-text body and the `/news` link.
- No console errors. No horizontal scroll at 375 px on `/news`, the admin list or the editor.

**Verify:** API-P03, API-P04, API-A19 to A22, and the new API-A39 to A42
(`routes/announcements.test.ts`, 17 tests, database); the sanitiser on its own
(`lib/sanitize.test.ts`, 10); the News page and the WhatsApp text (`pages/News.test.tsx`, 7).
E2E-09 and E2E-10 were covered at API level and by the DoD run.

**Decisions made inside the spec:**
- **New dependency: `sanitize-html`** (and `@types/sanitize-html`, as a production dependency per
  AGENTS.md §5). The roadmap asks for an allowlist sanitiser. A hand-written HTML sanitiser is
  exactly how stored XSS gets in, and the existing stack has no HTML parser.
- **Event dates only, no time of day.** D-05 / Q12 is still open; the date-only interim model in
  DATA_MODEL §7 is what was built.
- **Delete is permanent**, behind a confirmation that names the item. There is no Trash for
  announcements (Q11), and no backups (ADR-036).
- **Categories start empty.** FR-027 says the school supplies the list.
- **The editor is a small `contentEditable` with a toolbar** offering exactly what the sanitiser
  keeps (DESIGN §6.7: a simple editor, not a rich-text suite). Pasting brings plain text only.

**Not done:** a "recent announcements" block on the home page and on the admin dashboard; neither
page exists in that form yet.

### S17 — Gallery
**Status:** Complete — 5 December 2026
**Outcome** — Approved photographs and YouTube links appear publicly; unpublished ones do not.
**Covers** — FR-030, FR-031.
**Depends on** — S08, S13 for real images.
**Touches** — Gallery models, admin grid, public grid and viewer, video link management.
**Setup** — Supabase public bucket for real images.
**AI work** — Upload, publish state, ordering, categories, alt text, click-to-load YouTube embed.
**Owner action** — Supply approved photographs and confirm publication permission (school).
**Approach** — Upload is never public; publication is explicit. Only the video id is stored, never the URL.
**Acceptance** — New uploads invisible publicly; publishing reveals; private admission photos unreachable; embed loads nothing until clicked.
**Verify** — API-P05, API-A24, F-13, E2E-11.
**Risks / rollback** — An image of a child published without consent. The approval step and the permission record are the control.
**DoD** — Upload, publish, view publicly, unpublish, confirm removal.

**Completion note (5 Dec 2026).** **D-13 decided by the owner: stage then publish (ADR-037).**
Built:
- `galleryitems`, with a staged private key, a public key while published, and
  `permissionConfirmedAt`.
- `galleryvideos`, storing the id only.
- A second storage handle for the public bucket, plus a local stand-in for development.
- Admin upload, edit, publish (with the permission confirmation), unpublish, reorder, Trash,
  restore and permanent delete; video add, show/hide and remove; gallery categories (reusing S16's
  category screen).
- A public **Gallery** page: a photo grid with alt text and intrinsic sizes, a keyboard viewer
  (Esc, arrows, focus returned), and click-to-load YouTube.
- CSP updated: `img-src https://*.supabase.co` and `frame-src https://www.youtube-nocookie.com`.

**The DoD was performed against the real Supabase buckets**, with the built site served under the
production headers (`vite preview`), the local database, and a synthetic 900×600 image:

| Step | Private bucket `gallery-staging/` | Public bucket `gallery/` | Public URL of the photo |
|---|---|---|---|
| Uploaded, not published | 1 file | **0 files** | staged file via any public URL: `400` |
| Published (permission box ticked) | 1 | 1 | `200 image/webp`. `/gallery` showed it from `*.supabase.co`, loaded under the CSP |
| Unpublished | 1 | **0** | `/public/gallery` empty |
| Trashed, then permanently deleted | **0** | **0** | — |

"Publish now" stayed disabled until the permission box was ticked. The admin preview loaded only
through the authenticated route. A video (YouTube's own sample) appeared as a plain placeholder,
with **no YouTube reference in the page** until clicked, then loaded in the nocookie frame with no
CSP errors. No horizontal scroll at 375 px on `/gallery` or the admin gallery.

**Found and fixed while doing it:**
- **Supabase returned `544` (upstream timeout) on the first upload** while the free project was
  waking. The app answered a generic `500`, and the admission photo upload uses the same path. The
  storage driver now retries once on network errors and 502/503/504/544, and a storage failure is
  reported as `503` "Photo storage is temporarily unavailable… try again". Tested in
  `lib/storage/supabase.test.ts`.
- Adding "Gallery" made the public header overflow on a phone (413 px on a 375 px screen). The menu
  now wraps.
- The home page still said News & Events, Gallery and Contact were "built in later slices"; it now
  mentions only About and Academics.

**Verify:** API-P05, API-A24, F-13 (reworded for ADR-037), and the new API-A43 to A47
(`routes/gallery.test.ts`, 13 tests, database, checking which files exist in the private and public
folders); the link parser (`models/galleryvideo.test.ts`, 17); the page (`pages/Gallery.test.tsx`,
4, including "nothing from YouTube before a click"). E2E-11 was covered at API level and by the DoD
run.

**Beyond the spec, stated:** permanent delete for gallery photos (ADR-037 explains why), and the
publish-time permission confirmation (S17 "Risks" names it as the control).

**Owner action:** before publishing a real photo of a child, the school must actually hold that
permission. The checkbox records that the administrator confirmed it; it does not replace the
consent itself (D-11, `SECURITY.md` §13.3).

### S18 — FAQs, testimonials, settings
**Outcome** — The administrator manages FAQs, moderates testimonials, and edits school contact details.
**Covers** — FR-004, FR-032 to FR-035.
**Depends on** — S06.
**Touches** — Three models, three admin screens, two public pages.
**Setup** — None.
**AI work** — FAQ CRUD; testimonial consent enforcement and approve-then-publish; settings with validated placement lists.
**Owner action** — Approve consent wording before the public testimonial form is enabled.
**Approach** — Approval and publication are distinct, so one click cannot publish unreviewed parent text.
**Acceptance** — Consent false rejected; publishing unapproved → `409`; settings changes reflected publicly only after save; invalid placement lists rejected.
**Verify** — API-P06, API-P12, API-A23, API-A28, E2E-12.
**Risks / rollback** — Publishing a testimonial without permission. Consent flag enforced in the schema.
**DoD** — Submit, approve, publish, unpublish, confirm each step's public effect.

**Completed 9 December 2026.** Decisions first: ADR-038 (draft consent wording now, served by the
server and versioned on each testimonial; the administrator sets the displayed name per item;
admin-entered testimonials need a permission confirmation). DATA_MODEL §10–§12 updated; ARCHITECTURE
§15 Q17 (moving the academic session on) is closed by the Settings screen.

**DoD run** (local database, browser): a testimonial sent through the public form arrived
`pending` with the consent version; approved, it was **still not public**; the name was shortened
in the admin screen, then published, and the public page showed it under the new name; unpublished,
it **disappeared on the next load**. Settings: an `http://` map link was refused with the error on
the field; after saving, the Contact page and footer showed address, phone, map and WhatsApp, and
**no email row** because none was entered. An FAQ added unpublished, published, and expanded on
`/faqs`. No horizontal scroll at 375 px.

**Found and fixed while doing it:**
- Public reads are cached for 60 s, so a just-unpublished testimonial stayed visible in the browser.
  The testimonial list is now `no-cache` (ETag keeps it cheap), so withdrawal takes effect at once.
- The development seed wrote placeholder address and phone values, which would now be shown
  publicly. It leaves them empty.

**Verify:** API-P06, API-P12, API-A23, API-A28 (reworded: class lists are fixed, ADR-033), E2E-12
at API level, and the new API-A48 to A51 (`routes/content.test.ts`, 15 tests, database); the pages
(`pages/Testimonials.test.tsx`, 5).

**Owner actions:**
- **Confirm the consent wording (D-07).** Changing it means a new `TESTIMONIAL_CONSENT` version;
  earlier testimonials keep the version they agreed to.
- **Enter the school's real contact details** in Settings. Nothing is shown until then.
- **After deploying, run `npm run sync-indexes --workspace server`** once against production, for
  the new `faqs` and `testimonials` indexes (`autoIndex` is off).

### S19 — School information content
**Outcome** — The administrator edits the fixed text sections of About, Academics (Primary and Secondary) and Admissions. Public pages render them, and show an honest empty state where the school has not supplied text.
**Covers** — FR-002, FR-003.
**Depends on** — S18 for the settings pattern. The structure decision (ADR-030) is approved.
**Touches** — `server/src/models/pagecontent.ts`, `constants/pageSections.ts`, `routes/public/pages.ts`, `routes/admin/pages.ts`, `scripts/seed-pages.ts`; the About, Academics and Admissions pages; a new admin content editor.
**Setup** — None.
**AI work** — Seed four documents with their fixed key sets and empty bodies; public `GET` and admin `GET`/`PATCH`; strict key validation; sanitised HTML; an editor with one field per section.
**Owner action** — None to build. **The school must later supply the actual text** for each section — a content task, separate from this slice.
**Approach** — Section keys are a constant in code; the client maps each key to a fixed layout slot. There is no add, remove or reorder control, because the PRD forbids the administrator from changing page structure (ADR-030).
**Acceptance** — All four pages return their complete key set in the defined order; an unknown key is `422`; a result missing a key is `422`; edited text appears publicly; an unsupplied section renders the "not yet available" state rather than placeholder prose.
**Verify** — API-P16, API-P17, API-A29 to A32, plus a sanitisation test mirroring T-09.
**Risks / rollback** — Stored XSS through section bodies; editors mistaking an empty section for a bug. Sanitiser plus an explicit empty state.
**DoD** — Edit one section, see it publicly, and confirm an untouched section shows the empty state.

**Completed 10 December 2026.** No decision needed: ADR-030 fixes the structure.

**Built differently from "Touches", stated:** no `scripts/seed-pages.ts`. A page's document is
created on its first save, and reads always return the full key set with empty bodies, so there is
no production seed step to forget (DATA_MODEL §13 "As built"). The key set is in
`server/src/config/pages.ts` (there is no `constants/` folder); routes are `routes/public/pages.ts`
and `routes/admin/pages.ts`. Public pages are `/about`, `/academics/primary`,
`/academics/secondary`, and the requirements and process sections above the form on
`/admissions`. The header gained About and an Academics menu (Primary, Secondary); the admin screen
is "School pages".

**DoD run** (local database, browser): the About mission was edited and saved; `/about` showed it,
with history and vision showing "This information is not yet available". Switching page with
unsaved changes asked before discarding them. The Academics menu opened, navigated to Secondary
(five empty sections and an Apply link) and closed. Admissions showed both empty sections above the
form. No horizontal scroll at 375 px on `/about` (menu open) or `/admin/pages`.

**Not done here, for S20:** on a phone the header now wraps to three rows. DESIGN §3.1 asks for a
menu button on small screens; that belongs with S20's responsive work. *Done in S20 (11 Dec 2026).*

**Verify:** API-P16, API-P17, API-A29 to A32, the new API-A52, and T-09-style sanitising
(`routes/pages.test.ts`, 8 tests, database); the pages and the menu (`pages/About.test.tsx`, 4).

**Owner actions:**
- **The school supplies the text** for each section. Until then the pages say so honestly.
- **After deploying, run `npm run sync-indexes --workspace server`** against production once, for
  the `pagecontents` unique index.

### S20 — Accessibility, responsive, Stage 1 gate
**Outcome** — The site is usable by keyboard and screen reader, works on a phone, and meets the Stage 1 conditions.
**Covers** — FR-005, FR-038, and the Stage 1 gate.
**Depends on** — S14, **S15**, S16 to S19, **S21** (the admin is not complete without its dashboard). S15 is required here because `SECURITY.md` §17 and `TEST_PLAN.md` §13 make a completed restore drill a Stage 1 condition.
**Touches** — All pages; focus management, headings, labels, contrast, mobile tables.
**Setup** — Deployed environment.
**AI work** — Accessibility pass, responsive fixes, run the full Stage 1 checklist.
**Owner action** — Review the demonstration and confirm no real data has been entered.
**Approach** — Test with keyboard and a screen reader, not only an automated scan.
**Acceptance** — Zero serious axe violations; keyboard-only completion of the admission form; usable at 375 px; all Stage 1 conditions met.
**Verify** — `TEST_PLAN.md` §11 and §13; DEP-01 to DEP-10.
**Risks / rollback** — Claiming accessibility from a clean scan. Record residual issues instead.
**DoD** — Stage 1 acceptance checklist signed off with evidence.

**Status (11 Dec 2026): accessibility and responsive work done; Stage 1 not met.** Checked locally
against the development servers with synthetic data, and the live site for the DEP checks.

*Built:*
- **Phone navigation.** Public header: below 768 px, logo, Apply and a **Menu** button that opens the
  links as a list (DESIGN §3.1). Admin: below 1024 px, Sign out and a Menu button; the links are
  labelled text in DESIGN §3.3's order. Both close on Escape (focus returns to the button), on an
  outside click and on a page change; `aria-expanded` carries the state; the current page has
  `aria-current` and an underline. **Deviation:** DESIGN §3.3 asks for a desktop sidebar; a top bar
  with the same items is built.
- **Skip link** to `<main>` on public and admin pages; the sign-in page gained its `<main>`.
- **Page titles and focus after navigation** (`components/a11y/RouteAnnouncer.tsx`): each page sets
  `<title>` from its `<h1>` and, after an in-app navigation, moves focus to it, so a screen reader
  announces the new page. The first load leaves focus alone.
- **Reduced motion:** a `prefers-reduced-motion` rule in `index.css` suppresses transitions and
  animations site-wide.

*Found and fixed:*
| Finding | Where | Fix |
|---|---|---|
| axe **serious** `label-content-name-mismatch` (WCAG 2.5.3): visible "1. List" / "Unlink" not in the names "Numbered list" / "Remove link" | Rich-text toolbar (news, FAQs, school pages) | Visible text now matches the names |
| axe moderate `heading-order`: item titles were `h3` under the `h1` | `/news` | `h2` |
| A `<button>` inside a `<Link>` (invalid nesting, two tab stops for one action) | Home, Academics "Apply for admission" | The link is styled as a button (`buttonClasses`) |
| Error summary links all read "This field is required." — a listener cannot tell which field | Admission form | Each link names its field: "First name: This field is required." |
| After a successful submit the form, and the focused button, vanish; nothing announced | Admission, Contact (both forms), Testimonials | Focus moves to the confirmation |
| Inline confirmations hide their trigger, dropping focus; the alertdialog was not announced | Admin delete / publish / unsaved-changes panels (5 screens) | `ConfirmPanel`: focus to the safe choice (Cancel / Keep editing); on cancel, back to the trigger |
| The Apply link's name computed as "Applyfor admission" (space inside the hidden span) | Public header | Space moved outside the span |
| The unhandled-error log wrote the raw path, record id included, though the request log redacts it | `server/src/middleware/error.ts` | `redactPath` (DEP-05) |

*Verified:*
- **axe-core 4.14.1** (new client **devDependency**: the WCAG rule engine for the TEST_PLAN §11 scan;
  nothing in the stack checks these rules): **0 violations of any impact** on 42 page/width
  combinations — every public page at 1280 and 375 px, every admin screen at 1280 px (list, detail
  and editor pages included), the key admin screens at 375 px, and three pages at 768 px — after the
  fixes above. Re-scanned with the phone menus open, a delete confirmation open, and the admission
  form showing its error summary. How to run it: TEST_PLAN §11.
- **Keyboard-only completion of the admission form at 375 px:** skip link → fields by Tab and typing,
  gender and class by arrow keys, section radios by Space and arrows, Enter on a text field shows the
  error summary with focus on it, a summary link moves focus to its field, Enter on Submit sends it,
  and the record appears in the admin list.
- **No horizontal scroll** at 320 px (WCAG reflow, stricter than 200% zoom) on the main public and
  admin pages; none at 375 or 768 px on any scanned page.
- Tests: `components/site/SiteHeader.test.tsx` (menu, Escape, focus after navigation, titles,
  `aria-current`, Apply's name), additions to `pages/Admissions.test.tsx` (summary names, focus to
  the confirmation), `server/src/middleware/error.test.ts` (redacted path, nothing leaked).

*Residual issues — not claimed:*
- **No screen reader was run.** Announcements were checked as ARIA roles and focus movement, not
  heard. An NVDA (Windows) or VoiceOver (iPhone) pass by a person is still needed.
- Reduced motion is written, not observed under the system setting. Contrast was checked by axe in
  the default state only, not hover or focus states. Browser zoom itself was not used; reflow at
  320 px stands in for it.
- Not re-tested in S20: the gallery lightbox (focus handling from S17) and the rich-text editor with
  assistive technology.
- Chrome gives each segment of the native date-of-birth field its own Tab stop. That is browser
  behaviour, but it surprises some keyboard users.

*Stage 1 checklist (TEST_PLAN §13) — not met:*
| # | Condition | Status |
|---|---|---|
| 1 | T1, T2, T3 on the real domains | T3 **pass**. T1 (Safari, iPhone) **not run** — owner. T2 (cold start) **not measured** |
| 2 | §8 upload security | Automated tests from S05/S08/S13; not re-run against production in S20 |
| 3 | B-01 to B-05, one restore drill | **Not met — waived by the owner, ADR-036** (no backups) |
| 4 | E2E-01, 02, 04, 09, 11 | 01 and 02 verified locally in S20; 04, 09, 11 locally in S09, S16, S17. Not re-run on production |
| 5 | Accessibility scan clean; mobile and tablet verified | **Met locally**, with the residual issues above |
| 6 | No real child or parent data entered at any point | **Owner to confirm.** Before ADR-039 the live form invited real applications, so this may already be untrue; check the production list |
| 7 | Admission submission disabled or labelled a demonstration | **Superseded 21 Dec 2026 by ADR-040**: the label is removed and real applications are accepted. Was: **Met (11 Dec 2026, ADR-039).** The admission page shows a "Demonstration only" notice above the form and beside Submit (tied to the button with `aria-describedby`); Home and Academics no longer invite online applications. Verified locally: axe clean at 1280 and 375 px; `pages/Admissions.test.tsx` fails if the notice goes. **Not yet deployed** |
| 8 | All content sample or school-approved | School pages say "not yet available" rather than invent text; the testimonial consent wording is a draft (D-07). **Owner** |
| 9 | School told in writing what Stage 1 does and does not do | **Owner** |

*DEP-01 to DEP-10 (11 Dec 2026):* 01 secrets in the repository — **pass** (placeholders and docs
only). 02 `.env` ignored — **pass**. 03 build — **pass**. 04 errors on the live site — **pass**
(envelope and request id; no stack, path or query). 05 logs — **pass after the fix above**, reviewed
in code; Render's log stream was not inspected. 06 headers on the live site — **pass** (HSTS with
preload, CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`). 07 HTTPS — **pass** (Vercel 308).
08 `robots.txt` — **pass**. 09 health — **pass** (`{"status":"ok"}`). 10 uptime monitor — **not
configured** (I-08 deferred).

**Owner actions:** deploy (condition 7 is met in code only until then); run T1; confirm
conditions 6, 8 and 9; ideally a screen-reader pass by a person.

### S21 — Admin dashboard
*Added 10 December 2026: FR-017 had no slice. Numbered last to avoid renumbering; built before S20.*

**Outcome** — After sign-in, the administrator lands on a summary: application totals, new
enquiries, visit requests needing follow-up, recent announcements, upcoming events and quick links.
**Covers** — FR-017; DESIGN §3.3 item 1 and §6.2.
**Depends on** — S12 (enquiries, visit requests), S16 (announcements, events). Count definitions:
Q10, approved 24 October 2026 (`DECISIONS.md`, as specified in `API_SPEC.md` §4.1).
**Touches** — `services/dashboard.ts`, `routes/admin/dashboard.ts` (`GET /admin/dashboard`); a new
`/admin` dashboard page, which becomes the post-sign-in landing page; the admin menu's first item.
**Setup** — None.
**AI work** — One endpoint returning the counts in API_SPEC §4.1 using the approved definitions:
`applications.total` excludes trashed records; `enquiries.new` is `status = new` and not archived;
`visitRequests.needsFollowUp` is `status ≠ responded`, not archived, `preferredDate` today or later.
Recent announcements (published, not expired) and upcoming events (date today or later), a few
each, titles and dates only. Cards link to the matching filtered list. Explicit projections; counts
via `countDocuments` on indexed fields, no documents loaded to count them.
**Owner action** — None. `applications.thisMonth` was confirmed by the owner on 10 December 2026:
submitted in the current calendar month in school time (UTC+1), excluding trashed.
**Approach** — "Today" and "this month" are computed in school time (UTC+1, no daylight saving), the
same rule the date fields already use. No personal data on the dashboard: counts, titles and dates
only, never an applicant's or parent's name.
**Acceptance** — Each count matches its definition, including the edges (a trashed application, an
archived enquiry, a responded visit, a visit dated yesterday); the endpoint is `401` without a
session; empty states offer a next action rather than a zero card alone (DESIGN §6.2).
**Verify** — API-A53 to API-A56 (database).
**Risks / rollback** — A count silently disagreeing with its list. Each card links to the filtered
list it summarises, and the tests use the same edge records as the lists. A visit request whose
preferred date passed without a response drops out of "needs follow-up" by the approved definition;
the inbox still shows it. Read-only: nothing to roll back.
**DoD** — Seed records on each side of every boundary, sign in, and confirm each card's number and
link against the list it opens.

**Completed 10 December 2026.** `applications.thisMonth` was approved by the owner before building.

**DoD run** (local database, `seed:dev` synthetic records, browser): sign-in landed on `/admin`.
Applications 20 with 10 this month, new enquiries 1, visit requests needing follow-up 0, each
matching the list it links to, queried separately. The one visit request was dated 28 November, so
it was correctly not counted, and the card says past-dated requests are still in the list. "Open new
enquiries" opened the inbox already filtered to New; a bogus `?status=` value was ignored. No
horizontal scroll at 375 px. The boundaries themselves (trashed, archived, responded, yesterday and
today in UTC+1, month start in UTC+1, expired and draft announcements, finished events) are in the
database tests, with a fixed clock.

**Verify:** API-A53 to API-A56 (`routes/dashboard.test.ts`, 6 tests, 5 database);
`pages/admin/AdminDashboard.test.tsx` (3).

**Changed elsewhere:** the inbox reads `?status=` to preselect its filter; the admin menu starts with
Dashboard; `SCHOOL_UTC_OFFSET_MS` is exported from `services/announcements.ts` so the dashboard uses
the same school-day rule.

**Owner action:** none. No new collection or index; nothing to run on production.

---

## 8. Gates

| Gate | Requires | Blocks |
|---|---|---|
| **G1 — Core loop** | S06 complete and demonstrated | Any claim that the product works |
| **G2 — Auth verified** | S07 passed | Stage 1 launch |
| **G3 — Data safety** | S09, S15 complete | Real admission data — **waived by the owner 22 Nov 2026 (ADR-036): live without backups** |
| **G4 — Stage 1** | S20 and `TEST_PLAN.md` §13 | Showing the school |
| **G5 — Stage 2** | SG-01 to SG-12 and S2-01 to S2-12 | Real applications |

**G3 is the one that matters most.** Trash and permanent deletion (S09) plus a proven restore (S15)
are what stand between a mistake and permanent loss of a child's record. Neither may be skipped to
reach a demo sooner.

## 9. Approval record

**Approved by:** project owner, 24 October 2026 · **Revised:** 29 October 2026 (S13/S15 storage provider).

The slice order is approved as written, including the judgement call in §5 — **S05 runs before
S07**, accepting that authentication is built before cross-origin cookie behaviour is verified,
with the exposure contained to `server/src/lib/session-cookie.ts`.

This approves the **order and scope** of the slices. It does not:

- authorise any slice beyond the one currently in progress;
- substitute for the accounts needed by S07, S13, S14 and S15;
- close any item in §10.

Two decisions have since been taken: **D-01** (admission field baseline) and **D-02** (gender
values), both on 24 October 2026, recorded as ADR-031. **Q13** was resolved as ADR-030, which
unblocked S19.

Slices start at S00 and proceed in order unless the order is explicitly changed.

---

## 10. Decisions still outstanding

Recorded here so they are visible at the point they matter, not buried in a register.

**Resolved 24 October 2026** (kept visible so they are not reopened): **D-01** admission field
baseline and **D-02** gender values — ADR-031. **D-04** / Q13 editable school content — ADR-030.

| # | Decision | Needed before | Whose |
|---|---|---|---|
| D-03 | Supply class lists and academic session names (placeholders acceptable until Stage 1 demo) | S04 for real use | School |
| D-05 | Q12 — event time-of-day | S16 | You |
| ~~D-06~~ | Q15 — testimonial name display | **Resolved 9 Dec 2026 (ADR-038):** admin sets per item | — |
| D-07 | Consent wording for testimonials | **Interim (ADR-038):** draft wording live; school + counsel to approve before Stage 2 | School + counsel |
| D-08 | Q1 — Vercel Hobby eligibility | S14 | Vercel support |
| D-09 | Q7 — retention and permanent-deletion policy | Stage 2 | School |
| D-10 | Q6 — Atlas tier for Stage 2 | Stage 2 | School |
| D-11 | L-01 to L-10 in `SECURITY.md` §13.3 | Stage 2 | School + counsel |
| **D-12** | Backup destination: a second Supabase project, or a third bucket in the application project | S15 | You |
| ~~D-13~~ | Gallery publication | **Resolved 5 Dec 2026: stage-then-publish (ADR-037)** | — |

**None of these blocks S00.** The first that will matter is D-03, and only for real content at S04 — placeholders are acceptable until the Stage 1 demonstration.
