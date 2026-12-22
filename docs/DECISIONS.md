# Chosen School Website — Decision Log

**Document status:** Living record — baseline approved 24 October 2026
**Version:** 1.0
**Last updated:** 29 October 2026

> One entry per significant decision. A decision is only **Accepted** when the project owner has
> said so explicitly. Anything I have recommended is **Proposed** and must not be implemented as
> though it were settled. Superseded decisions stay in the log — the history is the point.

---

## Index

| ID | Title | Status |
|---|---|---|
| ADR-001 | Frontend stack: React + Vite + TypeScript + Tailwind | Accepted |
| ADR-002 | Frontend hosting: Vercel | Accepted (conditional) |
| ADR-003 | Backend: Express + TypeScript | Accepted |
| ADR-004 | Backend hosting: Render free web service | Accepted |
| ADR-005 | Database: MongoDB Atlas Free (M0) | Accepted |
| ADR-006 | ODM: Mongoose | Accepted |
| ADR-007 | Repository structure | Accepted |
| ADR-008 | Administrator maximum session duration: 12 hours | Accepted |
| ADR-009 | Two launch stages | Accepted |
| ADR-010 | Oracle Cloud single-VM architecture | Superseded |
| ADR-011 | PostgreSQL + Prisma | Superseded |
| ADR-012 | Supabase Free as database | Rejected |
| ADR-013 | Long-lived JWT in `localStorage` | Rejected |
| ADR-014 | Assuming Vercel Hobby eligibility | Rejected |
| ADR-015 | Same-origin API via Vercel rewrite | Accepted |
| ADR-016 | Session cookie strategy | Accepted |
| ADR-017 | Argon2id password hashing | Accepted |
| ADR-018 | Server-side sessions in Atlas | Accepted |
| ADR-019 | Cloudflare R2 for file storage | Superseded by ADR-032 |
| ADR-020 | Cloudflare R2 for backup destination | Superseded by ADR-032 |
| ADR-021 | PDF generation with `pdfkit` | Accepted |
| ADR-022 | One `announcements` collection with a `kind` discriminator | Accepted |
| ADR-023 | Bounded embedded revision history | Accepted |
| ADR-024 | `categories` collection | Accepted |
| ADR-025 | `auditlogs` collection, 12-month retention | Accepted |
| ADR-026 | Health information excluded from bulk PDF | Accepted |
| ADR-027 | 60-minute idle session timeout | Accepted |
| ADR-028 | Keep-alive pinger for Render | Accepted in principle, unverified |
| ADR-029 | Security control baseline (`SECURITY.md` §20) | Accepted |
| ADR-030 | School information as fixed structured fields (Q13) | Accepted |
| ADR-031 | Admission form field baseline (D-01, D-02) | Accepted |
| ADR-033 | Rate-limit counters stored in Atlas | Accepted |
| ADR-032 | Supabase Storage replaces Cloudflare R2 | Accepted |
| ADR-034 | Photographs included in bulk PDF export | Accepted |
| ADR-035 | Local development uses its own database, never Atlas | Accepted |
| ADR-036 | Go live without backups; S15 deferred (risk accepted) | Accepted |
| ADR-037 | Gallery photos staged privately, copied out on publish (D-13) | Accepted |
| ADR-038 | Testimonials: draft consent wording now; display name set per item (D-07 interim, D-06) | Accepted |
| ADR-039 | Admission form labelled a demonstration during Stage 1 | Superseded by ADR-040 |
| ADR-040 | Real applications accepted; privacy page; delete once used | Accepted |
| ADR-041 | Enquiries and visit requests can be permanently deleted | Accepted |
| ADR-042 | Class list confirmed; Nursery 1 and 2 added | Accepted |
| ADR-043 | Public site redesign: Style A, warm and friendly | Accepted |

---

## Accepted

### ADR-001 — Frontend stack
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** The public site and dashboard need a component model, a build tool, and type safety
across a form-heavy UI.

**Decision.** React with Vite, TypeScript, and Tailwind CSS.

**Consequences.** Vite produces a static bundle that any static host can serve, which keeps the
hosting decision (ADR-002) separable from the framework choice. Tailwind moves design decisions
into markup, so the token layer described in `DESIGN.md` §2.3 must be enforced by convention
rather than by a theme file.

---

### ADR-002 — Frontend hosting: Vercel
**Status:** Accepted, **conditional** · **Date:** 2026-10-24 · **Owner decision**

**Context.** Vercel is the preferred provider. Its Hobby plan is restricted to non-commercial
personal use, and a school website advertising admissions may fall outside that.

**Decision.** Vercel, subject to plan eligibility being confirmed.

**Consequences.** This is a **deployment condition for Stage 1** and a **blocker for Stage 2**.
Low traffic is not an eligibility argument — the restriction is about purpose, not volume. The
question must be put to Vercel Support in writing and the answer recorded here. If Hobby is not
eligible, the options are Vercel Pro (paid, requires approval), Cloudflare Pages, or Render
Static Sites; the provider is not to be changed silently.

**Follow-up.** Send the eligibility question. Record the written answer verbatim.

---

### ADR-003 — Backend: Express + TypeScript
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** The API owns validation, authorization, file handling, and PDF generation.

**Decision.** Node.js with Express and TypeScript.

**Consequences.** Express is a long-lived, well-understood choice with no framework-specific
lock-in. It also means the security controls are ones we write and must therefore test, rather
than ones a framework provides by default.

---

### ADR-004 — Backend hosting: Render free web service
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** A free host for a Node service was required.

**Decision.** Render's free web service.

**Consequences.** Render's own documentation states free instances should not be used for
production. Verified limits: spins down after 15 minutes idle, ~1 minute to wake, ephemeral
filesystem, may restart at any time, 750 instance hours per month, no shell. **Nothing permanent
may be stored on disk** (ADR-019), and no state may live in process memory — sessions and rate
limit counters go to Atlas (ADR-018).

**Follow-up.** Measure real cold-start latency through the proxy (TEST_PLAN T2).

---

### ADR-005 — Database: MongoDB Atlas Free (M0)
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** The data is document-shaped: applications with embedded student, guardian and
placement blocks; content items with optional event blocks.

**Decision.** MongoDB Atlas, Free tier.

**Consequences.** Verified limits: 0.5 GB, 500 connections, 100 operations/second, 32 MB
in-memory sort cap, 500 collections. The cluster **pauses after 30 days of inactivity** and
requires manual resumption — data is retained, not deleted. MongoDB documents the free tier as
being for learning and exploration, with no SLA; accepting it for Stage 2 is a decision the
school must make in writing, and is the most likely point at which the "fully free" constraint
fails.

**Follow-up.** Stage 2 tier decision.

---

### ADR-006 — ODM: Mongoose
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Decision.** Mongoose for schemas, validation, and population.

**Consequences.** Mongoose validation is application-level, not database-level. Every rule in
`DATA_MODEL.md` must therefore be enforced twice — once in the schema and once in Zod at the API
boundary — because a schema can be bypassed by a query that skips validation.

---

### ADR-007 — Repository structure
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Decision.**

```text
chosen-school/
├── client/
├── server/
├── docs/
├── README.md
└── root configuration
```

**Consequences.** No monorepo tooling, no `apps/` layout, no shared package. If shared types
become necessary, they are duplicated deliberately or introduced as a single small package —
that would be a new decision.

---

### ADR-008 — Administrator maximum session duration
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Decision.** 12 hours absolute maximum.

**Consequences.** Absolute expiry is stored on the session document at creation and never
extended. Sliding renewal may shorten the practical session but must never push it past 12 hours.

---

### ADR-009 — Two launch stages
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** The school is not replacing its paper admission process immediately.

**Decision.** Stage 1 is a demonstration and familiarisation deployment. Stage 2 is official
production use with real personal data. They have separate readiness requirements.

**Consequences.** A configuration acceptable for Stage 1 is not thereby acceptable for Stage 2.
The Stage 2 gate list in `ARCHITECTURE.md` §12.2 is the definition of "ready", and no real
application may be accepted before every item is closed. This also means the site can go live
sooner, provided the admission form is disabled or clearly labelled during Stage 1.

---

## Superseded

### ADR-010 — Oracle Cloud single-VM architecture
**Status:** Superseded (was Accepted 2026-10-22) · **Superseded by:** ADR-002, ADR-004, ADR-005

**Context.** Proposed on 22 October 2026 as a way to keep Express and PostgreSQL together on one
free host, with same-origin cookies and local `pg_dump` backups.

**Why superseded.** The project owner chose the Vercel/Render/Atlas direction on 24 October 2026.

**Consequences.** The Oracle arrangement remains the only option examined that avoids a
cross-origin proxy and keeps backups fully under the developer's control. It is recorded in
`ARCHITECTURE.md` Appendix A so the trade-off is not lost, but it is **not** a current
recommendation and must not be revived without a new decision.

---

### ADR-011 — PostgreSQL + Prisma
**Status:** Superseded (was Proposed) · **Superseded by:** ADR-005, ADR-006

**Why superseded.** The database decision changed to MongoDB with Mongoose.

**Consequences.** All PostgreSQL, Prisma, migration and foreign-key language has been removed
from the technical documents. Relational guarantees that the application now has to provide for
itself are listed in `DATA_MODEL.md` §17.

---

## Rejected

### ADR-012 — Supabase Free as the database
**Status:** Rejected · **Date:** 2026-10-24

**Context.** Considered as an alternative to Atlas.

**Why rejected.** Verified on 24 October 2026: Free projects **pause after 7 days of
inactivity**, and the free plan includes **no backups and no point-in-time recovery**. A school
site can plausibly go a week without a database request during holidays, and an unpause requires
a manual dashboard action. Separately, using Supabase's auth and generated API would replace
Express and move authorization into row-level security policies — a different architecture, not
a drop-in database.

---

### ADR-013 — Long-lived JWT in `localStorage`
**Status:** Rejected · **Date:** 2026-10-24

**Why rejected.** Cannot be revoked before expiry, readable by any XSS, and offers no benefit
with a single administrator where horizontal scaling is irrelevant.

---

### ADR-014 — Treating Vercel Hobby as eligible by assumption
**Status:** Rejected · **Date:** 2026-10-24

**Why rejected.** The fair-use guidelines restrict Hobby to non-commercial personal use, and
name "advertising the sale of a product or service" and "receiving payment to create, update, or
host the site" as commercial. Proceeding on an assumption would put the school's site at risk of
suspension at an arbitrary time. The question is asked and answered in writing, or the provider
changes (ADR-002).

---

## Accepted 24 October 2026 — technical proposals

These were proposed in the architecture documents and accepted when the project owner approved
the document set. Each entry states what was accepted, and what still has to be *verified* before
it can be called working. Acceptance of a design is not evidence that it behaves as designed.

### ADR-015 — Same-origin API via Vercel rewrite
**Status:** Accepted · **Date:** 2026-10-24

**Context.** `<project>.vercel.app` and `<service>.onrender.com` are different sites. A cookie set
by the API is third-party, so `SameSite=Lax` fails and `SameSite=None` is blocked by Safari.

**Options.**
1. Rewrite `/api/*` on Vercel to the Render service — browser sees one origin.
2. `SameSite=None; Secure` with a credentialed CORS allowlist — works in Chrome, fails in Safari
   and private browsing.
3. Buy a domain and use `api.` subdomain — correct, but costs money.

**Proposal.** Option 1.

**Consequences.** CORS becomes unnecessary and should be omitted entirely. The cookie is
first-party and `__Host-` becomes usable. Two risks must be measured, not assumed: whether the
proxy holds a ~60 second cold start, and whether client IP survives for rate limiting. If it
fails, option 2 with a documented Safari limitation is the fallback.

**Follow-up.** TEST_PLAN T1–T4.

---

### ADR-016 — Session cookie strategy
**Status:** Accepted · **Date:** 2026-10-24 · **Depends on:** ADR-015

**Proposal.** `__Host-cs_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`.

**Consequences.** The `__Host-` prefix makes the browser reject the cookie if any of those
attributes are wrong, so a future misconfiguration fails visibly. Only valid if ADR-015 holds.

---

### ADR-017 — Argon2id password hashing
**Status:** Accepted · **Date:** 2026-10-24

**Proposal.** Argon2id at OWASP-baseline parameters, with parameters stored alongside each hash so
they can be raised without invalidating credentials.

**Consequences.** Requires native bindings, which build fine on Render's Linux runtime. If the
build ever fails, the fallback is bcrypt with a high cost factor — a decision, not a silent swap.

---

### ADR-018 — Server-side sessions stored in Atlas
**Status:** Accepted · **Date:** 2026-10-24

**Proposal.** Session documents keyed by a SHA-256 hash of the cookie token, with absolute and
idle expiry, revoked by deletion.

**Consequences.** Revocation is immediate. It adds one indexed read per authenticated request,
which is negligible at this scale. A TTL index provides housekeeping, but the application must
still check expiry explicitly because the TTL monitor runs only about once a minute.

---

### ADR-019 — Cloudflare R2 for file storage
**Status:** **Superseded** (was Accepted 24 Oct 2026) · **Superseded by:** ADR-032, 29 Oct 2026

**Decision as it stood.** Cloudflare R2, three buckets: private admission photographs, public
gallery images, backups. 10 GB free, zero egress, bucket-scoped tokens, no inactivity pause.

**Why superseded.** The project owner selected Supabase Storage on 29 October 2026. Nothing had
been provisioned under this decision — no account, bucket or token ever existed — so the change
costs configuration, not migration.

**What was given up, recorded so it is not rediscovered as a surprise:** 10 GB instead of 1 GB;
zero egress instead of 5 GB/month; no inactivity pause instead of a 7-day pause; and tokens that
could be scoped to a single bucket. The last is the one with a security consequence — see ADR-032
and D-12.

---

### ADR-020 — Cloudflare R2 for the backup destination
**Status:** **Superseded** (was Accepted 24 Oct 2026) · **Superseded by:** ADR-032, 29 Oct 2026

**Decision as it stood.** Encrypted `mongodump` archives and file archives uploaded to a separate
R2 bucket, encrypted client-side with a key held offline, using a token scoped to that bucket alone.

**Why superseded.** Same provider change as ADR-019.

**What survives.** The requirement survives intact: backups are encrypted before upload, the key is
held offline, and the application server must not be able to delete them. What does **not** survive
is the mechanism — a Supabase service-role key cannot be scoped to one bucket, so the separation
must be achieved with a second project (D-12) rather than by token scope.

---

### ADR-021 — PDF generation with `pdfkit`
**Status:** Accepted · **Date:** 2026-10-24

**Context.** FR-020 requires printing and PDF export, individually and in bulk.

**Options.** Headless Chromium (faithful to the HTML, ~300–500 MB per render); `pdfkit` (a
programmatic layout, small footprint).

**Proposal.** `pdfkit` with a fixed layout template.

**Consequences.** Render's free instance has limited memory; Chromium is not viable there. A
fixed layout is more predictable for a form than an HTML render, and bulk export of 50 records
becomes one streaming response. The cost is that the PDF layout is maintained separately from
the web UI.

---

### ADR-022 — One `announcements` collection with a `kind` discriminator
**Status:** Accepted · **Date:** 2026-10-24

**Context.** Announcements and events share the draft/publish workflow, categories, expiry, and
one admin editor, and appear on one public page with two tabs.

**Proposal.** One collection, `kind: 'announcement' | 'event'`, with a conditional `event` block.

**Consequences.** One set of publishing rules instead of two. The conditional requirement needs an
explicit validator, since `required` alone cannot express "required only when kind is event".

---

### ADR-023 — Bounded embedded revision history
**Status:** Accepted · **Date:** 2026-10-24

**Context.** FR-019 requires recording edits and preserving original values "where practical".

**Options.** A separate `revisions` collection (complete, unbounded, one more query per record);
an embedded bounded array (simple, capped).

**Proposal.** Embedded array of the last 50 field-level changes.

**Consequences.** Keeps the history with the record and requires no join. History beyond 50 edits
is lost — acceptable for a record edited a handful of times. If the school later wants a full
audit trail, that becomes a new collection and a new decision.

---

### ADR-024 — `categories` collection rather than a list in settings
**Status:** Accepted · **Date:** 2026-10-24

**Proposal.** A small collection with `scope` (`gallery` or `announcement`), so items reference a
stable id.

**Consequences.** Renaming a category is one write rather than a bulk update across items.
Deleting one that is in use is blocked rather than silently orphaning content — the extra click
is deliberate.

---

### ADR-025 — `auditlogs` collection with 12-month retention
**Status:** Accepted · **Date:** 2026-10-24

**Context.** Permanent deletion of a child's record should leave a trace, and authentication
events are needed for incident response.

**Proposal.** Log auth events and permanent deletions only. Never store the deleted content
itself.

**Consequences.** If the audit entry copied the deleted data, deletion would be a fiction — the
personal data would survive in the log. Retention of 12 months is proposed, not agreed, and is
coupled to the retention policy that is still open.

---

### ADR-026 — Health information excluded from bulk PDF export
**Status:** Accepted · **Date:** 2026-10-24

**Proposal.** Health information appears in the single-record PDF but not in a bulk export.

**Consequences.** A bulk file is more likely to be emailed or printed and left unattended. The
cost is that a bulk export is not a complete record, which must be stated in the UI so nobody
relies on it as one.

---

### ADR-027 — 60-minute idle session timeout
**Status:** Accepted · **Date:** 2026-10-24

**Proposal.** Sliding 60-minute idle timeout inside the 12-hour absolute ceiling (ADR-008).

**Consequences.** A dashboard left open on a shared office machine locks itself. The administrator
will occasionally be interrupted mid-task; the UI must re-authenticate without losing unsaved
work, or the timeout will be worked around.

---

### ADR-028 — Keep-alive pinger for Render
**Status:** Accepted in principle, **unverified** · **Date:** 2026-10-24

**Context.** Render free spins down after 15 minutes idle. 24/7 uptime is ~730 hours against a
750-hour monthly allowance, leaving almost no headroom.

**Proposal.** External pings during active hours only (e.g. 06:00–22:00, ~480 hours), not 24/7.

**Consequences.** Removes cold starts from the school day without exhausting the allowance.
**Whether deliberate keep-alive traffic is acceptable under Render's terms is unverified** and must
be checked before it is relied upon. It also conflicts with the idle-reduction premise of the free
tier, which is a fair question for Render to answer rather than for us to assume.

---

## Accepted 24 October 2026 — security controls

### ADR-029 — Security control baseline
**Status:** Accepted · **Date:** 2026-10-24

**Context.** `SECURITY.md` and `THREAT_MODEL.md` were prepared for review. Most controls restate
decisions already accepted; a number were new.

**Decision — controls approved:**

1. Authorization middleware applied to the whole `/admin` router, not per handler.
2. Immutable fields (`submittedAt`, `deletedAt`, `revisions`, `search`, `status`, `publishedAt`,
   `_id`) rejected with a validation error rather than silently ignored.
3. Unknown request keys stripped, not merged.
4. Boot-time configuration validation; refuse to start on a missing or malformed required value.
5. Startup logs variable **names**, never values.
6. MFA on Vercel, Render, Supabase, Atlas and GitHub accounts.
7. Lockfile committed and `npm ci` used in builds; dependencies reviewed before being added.
8. Public source maps disabled in production.
9. Explicit security header set, including a Content-Security-Policy.
10. Password change deletes all sessions; logout deletes the session row.
11. Session expiry checked on every request rather than delegated to the TTL index.
12. Bulk PDF export excludes health information (ADR-026) **and** is `no-store`.

**Consequences.** Items 1 and 2 are cheap now and expensive to retrofit — a missing middleware
line is invisible in review, and a mass-assignment hole is a data-integrity failure. Items 6 and 7
are process controls that depend on discipline rather than code, which makes them the most likely
to lapse; they are recorded here so that lapse is visible.

**What this decision does not cover.** DPIA, NDPC registration, processor agreements, cross-border
transfer basis, consent and age verification, and retention policy. Those are L-01 to L-10 in
`SECURITY.md` §13.3. Neither of us can approve them: they belong to the school, with qualified
counsel. Approving this document does not make the system lawful, and it does not verify any
control — SEC-01 to SEC-14 remain unrun.

---

## Accepted 24 October 2026 — content and admission baseline

### ADR-030 — School information as fixed structured fields (Q13, Option A)
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Context.** FR-003 requires the administrator to manage the school's history, mission, teaching
approach, facilities, extracurricular activities and admission requirements without code edits.
The PRD non-goals forbid the administrator from changing layout, page structure or navigation.
Those two requirements pull in opposite directions unless the editable surface is bounded.

**Options considered.** (a) Free-form content blocks the administrator could add, remove and
reorder; (b) a fixed set of named text fields per page; (c) content fixed in code with only
contact details editable.

**Decision — Option A, fixed structured fields.** Each content page is composed of a fixed set of
named text sections defined in code. The administrator may edit the body text of each section. The
administrator may **not** add, remove, reorder, rename or restyle sections, and cannot change
layout.

| Page key | Fixed sections |
|---|---|
| `about` | `history`, `mission`, `vision` |
| `academics-primary` | `introduction`, `classesOffered`, `teachingApproach`, `facilities`, `extracurricularActivities` |
| `academics-secondary` | `introduction`, `classesOffered`, `teachingApproach`, `facilities`, `extracurricularActivities` |
| `admissions` | `requirements`, `process` |

**Consequences.**
- The section set is a constant in the codebase. Changing it is a code change and a new decision,
  not something the school can do from the dashboard.
- Stored as one document per page in a `pagecontents` collection (`DATA_MODEL.md` §13).
- Section bodies are sanitised HTML, and are a stored-XSS surface exactly like announcement bodies.
- A section the school has not supplied is **empty**, and the public page shows an honest
  "information not yet available" state. It is never filled with invented text.
- The school still has to supply the actual content. That is a content-provision task, separate
  from this decision, and it is not satisfied by this approval.

**Supersedes.** Q13, previously recorded as blocking implementation.

---

### ADR-031 — Admission form field baseline (D-01, D-02)
**Status:** Accepted · **Date:** 2026-10-24 · **Owner decision**

**Decision.**
1. **D-01.** The proposed admission field list in `PRD.md` §6.2 is the agreed baseline, with the
   required and optional status exactly as proposed there. The typed parent/guardian full name is
   **required** as a signature.
2. **D-02.** The permitted values for `gender` are **`male` | `female`**.

**Consequences.**
- `DATA_MODEL.md` §4.2 and `API_SPEC.md` §2.6 are the implementation contract; they are now
  aligned rather than provisional.
- A later change to the field list — adding, removing, or changing requiredness — is a **schema
  change**, requiring a migration plan and a new decision. It is not a form tweak.
- The system still makes **no claim about the legal validity** of a typed signature. Recording a
  name is not evidence that the signatory is the guardian; that remains L-04 in `SECURITY.md`
  §13.3, for the school and counsel.
- **This approval does not authorise collecting real personal data.** The Stage 2 gates in
  `PRD.md` §4.4 and `SECURITY.md` §18 remain in force and unmodified.

---

## Accepted 29 October 2026 — infrastructure change

### ADR-032 — Supabase Storage replaces Cloudflare R2
**Status:** Accepted · **Date:** 2026-10-29 · **Owner decision**

**Context.** The project owner selected Supabase Storage as the file-storage provider, replacing
Cloudflare R2 completely. R2 had been selected but never provisioned.

**Decision.**

1. **File storage:** Supabase Storage. Two buckets in the application project —
   `admissions-private` (private) and `gallery-public` (public read).
2. **Upload middleware:** Multer, unchanged.
3. **MongoDB Atlas remains the application database.** Supabase Database, Supabase Auth and
   RLS-based authorization are **explicitly not adopted**. Supabase holds files and nothing else.
4. **Private files** are streamed through the authenticated API using the service-role key. No
   signed URL is issued for an admission photograph.
5. **Backups** are encrypted archives uploaded to a `backups` bucket in a **second project**
   (D-12), so the application key cannot reach them.

**Consequences — the parts that are not a rename:**

- **Smaller free tier.** 1 GB instead of 10 GB; 5 GB monthly egress instead of zero; 50 MB per
  file; **the project pauses after 7 days idle**; **no backups on the free plan**.
- **The 7-day pause is a new operational risk.** R2 never paused. A quiet week now breaks uploads
  and gallery images until someone resumes the project.
- **The service-role key cannot be scoped.** It bypasses row-level security for the whole project.
  Bucket-level credential separation is therefore impossible, and project-level separation (D-12)
  replaces it.
- **A public bucket serves every object in it.** The approved "an uploaded image is not public
  until published" control cannot be implemented with a database flag alone (D-13).
- **Signed URLs cannot be revoked individually**, which reinforces the existing decision not to
  use them for admission photographs.
- **Supabase becomes a data processor** under NDPA s.29, joining the processor-terms requirement
  (L-06) and the cross-border transfer question (L-05).

**Supersedes:** ADR-019, ADR-020.

**Still open:** D-12 (backup project), D-13 (gallery publication control), and whether the Supabase
free tier is acceptable for Stage 2.

---

## Open — not yet decided

**Resolved by the 24 October 2026 approval** (recorded so they are not reopened without reason):

| # | Item | Now |
|---|---|---|
| Q4 | Photo storage provider | **Supabase Storage** (ADR-032, superseding ADR-019) |
| Q5 | Backup destination | Supabase Storage backup project (ADR-032), subject to **D-12** |
| Q8 | Backup retention | 30 daily + 12 monthly, subject to Q7 |
| Q9 | PDF approach | `pdfkit`, server-side (ADR-021) |
| Q10 | Dashboard count definitions | As specified in `API_SPEC.md` §4.1. `applications.thisMonth` added and approved by the owner 10 December 2026: submitted in the current calendar month in school time (UTC+1), excluding trashed |
| Q11 | Archive vs Trash | Archive only for enquiries and visits; Trash is applications-only. **Superseded 21 Dec 2026 by ADR-041:** archived records can be permanently deleted |
| Q13 | Admin editing of school information | Fixed structured fields, Option A (ADR-030) |
| Q14 | Health data in bulk PDF | Excluded (ADR-026) |
| Q16 | Idle timeout | 60 minutes sliding (ADR-027) |

Also resolved on 24 October 2026, outside the Q numbering: **D-01** (admission field baseline) and
**D-02** (gender values) — both in ADR-031.

**Still open.** These are not decisions waiting on preference — they are facts to be established
or decisions the school must make. None can be closed by approving a document.

| # | Item | Why it is still open |
|---|---|---|
| Q1 | Vercel Hobby eligibility | Requires Vercel's written answer. SG-01 |
| Q2 | Proxy survives a ~60 s cold start | Must be measured on the deployed domains (TEST_PLAN T2) |
| Q3 | Keep-alive acceptable under Render's terms | Unverified; do not rely on it until checked |
| Q6 | Atlas tier for Stage 2 | School decision, in writing. SG-02 |
| ~~Q7~~ | Retention and permanent-deletion policy | **Resolved 21 Dec 2026: ADR-040** — deleted once used |
| ~~Q12~~ | Event time-of-day | **Resolved 21 Dec 2026 by the owner: dates alone are enough** (D-05). No time field |
| Q15 | Testimonial name display | School preference |
| **D-12** | Backup destination: second Supabase project, or a third bucket in the application project | Decides whether a compromised API can delete the backups of the data it just corrupted |
| ~~D-13~~ | Gallery publication control | **Resolved 5 December 2026: ADR-037**, stage-then-publish |

**Note on Q13.** Resolved by ADR-030. FR-003 is satisfied by a fixed set of named sections per
page, editable in the dashboard but not addable, removable or reorderable. `settings` continues to
hold contact details, social links, branding and placement lists; `pagecontents` holds the
long-form page text. The school's actual content is still outstanding — that is a content task,
not a decision.

---

### ADR-033 — Rate-limit counters stored in Atlas
**Status:** Accepted · **Date:** 2026-11-03 · **Depends on:** ADR-018

**Context.** `ARCHITECTURE.md` §7.5 requires rate-limit counters to live in Atlas rather than
process memory, because Render may restart the process at any time and silently reset in-memory
limits. No collection was ever defined for them, so S05 could not implement login rate limiting
without inventing storage.

**Proposal.** A `ratelimits` collection holding one document per counter key, with a TTL index on
`expiresAt`. Keys are namespaced strings — `login:ip:<ip>` and `login:email:<email>` — so a single
collection serves every surface listed in §7.5 without a schema change per surface.

**Consequences.** Counters survive a restart and are shared by every instance, which is the whole
point. The cost is a database write per failed login attempt and one read per attempt; at this
scale that is negligible. The TTL index is housekeeping only — the window is enforced by comparing
`windowStart`, never by relying on the TTL monitor, for the same reason sessions do not.

**Rejected:** process memory (resets on restart, and multiple instances would each keep their own
count); counting only on the `admins` document (gives no per-IP limit and cannot count attempts
against an email that does not exist, which is exactly the enumeration case worth limiting).

---

### ADR-034 — Photographs included in bulk PDF export
**Status:** Accepted · **Date:** 2026-11-22 · **Owner decision** · **Related:** ADR-021, ADR-026

**Context.** `API_SPEC.md` §4.2 lists "photo if present" among the PDF contents without separating
single from bulk. The first implementation embedded the photograph only in the single-record
export. That was never decided; it was found during the S11 check on 21 November 2026.

**Decision.** A bulk export carries each record's photograph, as the single export does. Health
information stays out of bulk (ADR-026 is unchanged).

**Consequences.** A bulk file is now a better identification document, and that is also the risk:
ADR-026's reasoning applies to photographs too. Bulk files are more likely to be emailed or printed
and left about, and a child's photograph is personal data. The owner accepted this for the
practical value of a printed list with faces. To keep the file and the memory cost bounded (up to
50 records on a 512 MB Render instance), photographs are re-encoded at no more than 440 px on the
long edge. That is about four times the printed size, so print quality is unaffected. A missing or
unreadable photograph is left out, and the record is still exported.

---

### ADR-035 — Local development uses its own database, never Atlas
**Status:** Accepted · **Date:** 2026-11-22 · **Owner decision** · **Supersedes:** `ENVIRONMENT_VARIABLES.md` §5.2 (shared database)

**Context.** Until now `npm run dev:server` read `MONGODB_URI` from `server/.env`, so local work
read and wrote the Atlas cluster intended for production. `ENVIRONMENT_VARIABLES.md` §5.2 recorded
this as deliberate, to keep one database and one set of credentials. The cost was that a mistaken
local `seed`, `deleteMany` or test session reached the production database, and that synthetic
development records would mix with real applications once Stage 2 begins (ARCHITECTURE §15 Q18).

**Decision.**
- `server/.env.development` sets `MONGODB_URI=mongodb://127.0.0.1:27017` and
  `MONGODB_DB_NAME=chosen_school_dev`. Development therefore never sees the Atlas URI, even though
  it still sits in `server/.env`.
- The local database is the `mongod` binary the test tooling already pins (6.0.14), started with
  `npm run dev:db` and a persistent data directory `server/.mongo-dev/` (gitignored). No new
  dependency, and nothing to install by hand.
- Development variants of the database scripts, `seed:dev`, `sync-indexes:dev` and
  `provision-admin:dev`, load the same two files. The unsuffixed scripts are unchanged and still
  target `server/.env`.
- **Boot refuses a remote database in development.** With `NODE_ENV=development`, a
  `MONGODB_URI` whose host is not `localhost` or `127.0.0.1` is a configuration error
  unless `ALLOW_REMOTE_DEV_DB=true`. That variable was already planned in
  `ENVIRONMENT_VARIABLES.md` §5. The guard catches the override being deleted or mistyped, which
  would otherwise silently put development back on Atlas.

**Consequences.** Development data and production data cannot mix, and a local mistake cannot
reach the school's records. The cost: a fresh machine starts with an empty database (indexes, an
admin and optionally seed data are created with the `:dev` scripts), and developing against a
second Atlas cluster needs the explicit opt-in. Supabase is not affected yet: storage is the local
driver until S13, and S13 must keep development on the local driver or on a separate project.

**Rejected:** a second database name on the same Atlas cluster. It still puts production
credentials on every development run, and one typo in the database name reaches production. A
second M0 cluster stays possible through `ALLOW_REMOTE_DEV_DB`, but is not the default.

---

### ADR-036 — Go live without backups; S15 deferred (risk accepted)
**Status:** Accepted · **Date:** 2026-11-22 · **Owner decision, risk knowingly accepted** · **Affects:** ROADMAP S15, S20, gate G3; SECURITY §17; D-12

**Context.** The roadmap required a tested, off-site backup (S15) before real admission data (gate
G3) and before Stage 1 (S20). On 22 November 2026, with the site already deployed to Vercel and
Render, the owner decided not to build backups for now and to accept real applications anyway.
The choice was put as "test data only until backups exist" or "go live without backups". The owner
chose the second.

**Narrowed by ADR-039 (11 Dec 2026), then widened again by ADR-040 (21 Dec 2026):** the site
accepts real applications. The no-backups waiver below is unchanged.

**Decision.** S15 is deferred indefinitely. Gate G3 is **waived by the owner**, not met. D-12 (the
backup project) stays open until S15 resumes.

**Consequences, stated plainly so they are not forgotten:**
- **A lost record cannot be recovered.** Atlas M0 keeps no backups, and neither does the free
  Supabase plan (ADR-032). An accidental permanent delete, a bad migration, a compromised admin
  session, or Atlas or Supabase losing the data means that child's application and photograph are
  gone.
- **Permanent delete now means permanently gone** in the strongest sense. The two-step confirmation
  (S09) is the only safeguard left.
- AGENTS.md §8 requires "a fresh backup taken first" before any structural migration. **With no
  backups, no structural migration may run** until S15 is done or the owner approves an
  exception for that specific migration.
- The Stage 1 checklist (S20, SECURITY §17) cannot be fully met. Any claim of Stage 1 readiness
  must state this waiver.

**Revisit when:** the volume of real applications makes a loss unacceptable, before the first
structural migration, or before Stage 2 (SG-02).

---

### ADR-037 — Gallery photos are staged privately, then copied out on publish (D-13, Option A)
**Status:** Accepted · **Date:** 2026-12-05 · **Owner decision** · **Resolves:** D-13 · **Related:** ADR-032, ARCHITECTURE §8.4, THREAT_MODEL T-32

**Context.** `gallery-public` is a public bucket: every object in it can be fetched by anyone with
its URL. The approved rule, "an uploaded image is not public until an administrator publishes
it", therefore cannot be enforced by a database flag alone (ARCHITECTURE §8.4).

**Decision — Option A, stage then publish.**
- A new gallery upload is validated and re-encoded exactly like an admission photograph (magic
  bytes, ≤5 MB, WebP, metadata stripped). It is stored in the **private** bucket under
  `gallery-staging/<uuid>.webp`. Nothing public exists yet.
- **Publish** copies the object into `gallery-public` under a new UUID key and records that key.
  It requires the administrator to confirm that the school has permission to publish the image.
  The confirmation time is stored (`permissionConfirmedAt`) and written to the audit log.
- **Unpublish** deletes the public copy and clears its key. The staged original stays, so the
  photo can be published again.
- **Move to Trash** unpublishes first. **Permanent delete** (Trash only) removes any public copy,
  then the staged object, then the document, then writes the audit entry: the same order as
  DATA_MODEL §4.6.
- The admin screens preview staged images through an authenticated, `no-store` route, never a
  public URL.

**Consequences.** The approved control holds exactly: an unpublished image has no public object
to fetch (T-32 closed). The cost is one copy per publish, two keys per published image, and a
small amount of duplicate storage while an image is published. Permanent delete was added beyond
API_SPEC §4.6, which lists only Trash and Restore, because a photo whose consent is withdrawn
must be removable for good, and the free plan's 1 GB is finite.

**Rejected:** Option B (upload straight to the public bucket). It is simpler, but an uploaded,
unpublished photo of a child would be reachable by anyone holding its URL.

---

### ADR-038 — Testimonials: draft consent wording now, display name set per item (D-07 interim, D-06)
**Status:** Accepted · **Date:** 2026-12-09 · **Owner decision** · **Affects:** D-06, D-07, ROADMAP S18, PRD FR-032/FR-033

**D-07 — consent wording.** The roadmap held the public testimonial form back until the school
(and counsel) approved the consent wording. The owner chose to go live with **draft wording
written during S18**, accepting that parents will agree to text that has not been approved.
- The wording is a versioned constant (`TESTIMONIAL_CONSENT` in the server, served to the form at
  `GET /public/testimonials/consent`), and **each testimonial stores the version its author agreed to** (`consentVersion`,
  e.g. `draft-2026-12-09`). When approved wording replaces it, the version changes, and earlier
  submissions remain traceable to what they agreed to.
- The draft says only what the system actually does: the school reviews before publishing, may
  shorten or edit for length, may decline to publish, and removes it on request.
- **Revisit:** replace with approved wording before Stage 2 (SG list), or sooner if the school or
  counsel object. D-07 stays open, now as "approve the draft", not "write it".

**D-06 — how the author's name appears.** The parent gives a name "as you would like it shown";
the administrator may edit it before publishing (for example "Mrs A., parent"). No automatic
formatting is applied, so the school can set a house style later without a code change. D-06 is
resolved as an editorial choice per item.

**Also decided inside S18, recorded here:** testimonials received through other channels may be
entered by the administrator only with an explicit confirmation that the author's permission was
obtained (FR-033), stored as `source: 'admin'`, `consentVersion: 'admin-confirmed'`.

---

### ADR-039 — The admission form is labelled a demonstration during Stage 1
**Status:** Superseded by ADR-040 (21 Dec 2026) · was Accepted · **Date:** 2026-12-11 · **Owner decision** · **Resolves:** TEST_PLAN §13 condition 7 · **Related:** ADR-009, ADR-036

**Context.** Stage 1 requires the admission form to be "either disabled or explicitly labelled a
demonstration" (TEST_PLAN §13, ADR-009). The S20 checklist found it was neither. ADR-036 had chosen
to accept real applications without backups, which conflicts with that condition. Asked to choose,
the owner chose to label the form.

**Decision.** The admission page shows a demonstration notice above the form and again beside the
Submit button: the site is being tested, the form is not yet the school's official way to apply,
real details about a child must not be entered, and parents should contact the school to apply. The
form still submits, so the flow can be shown. The wording is one constant
(`ADMISSION_DEMO_NOTICE`, `client/src/lib/messages.ts`).

**Consequences.**
- This **narrows ADR-036**: the site no longer invites real applications. ADR-036's no-backups
  waiver stands; its "accept real applications anyway" no longer describes what the site asks for.
- Anything submitted is still stored as normal; a parent may ignore the notice. Records already
  received before the notice are not changed.
- **Removing the notice is the switch to real applications** and must wait for the Stage 2 gate
  (TEST_PLAN §14) or a new owner decision. It is a code change, not a setting, so it cannot be
  switched off by accident.

---

### ADR-040 — Real applications accepted; privacy page; delete once used
**Status:** Accepted · **Date:** 2026-12-21 · **Owner decision, risk knowingly accepted** · **Supersedes:** ADR-039 · **Resolves:** Q7, D-09 · **Related:** ADR-009, ADR-036

**Context.** ADR-039 labelled the admission form a demonstration. On 21 December 2026 the owner
decided to go live with real applications instead, and asked for a privacy page stating that
information is deleted immediately after use. Asked what "after use" means, the owner chose: once
the admission decision has been given.

**Decision.**
- The "Demonstration only" notice is removed; the site invites real applications.
- A public **Privacy** page (`/privacy`) says what each form collects, why, who can see it, where it
  is stored, when it is deleted, and how to ask for access, correction or deletion. It is linked from
  the footer and beside the submit button of every form.
- **Retention (Q7, D-09):** an application is permanently deleted once the school has given the
  parent its admission decision (if admitted, after the details are copied into the school's own
  records). An enquiry or visit request is permanently deleted once it has been dealt with (ADR-041).
  A published testimonial stays while published and is deleted on request. Deletion is done by the
  administrator; the system does not delete on a timer.

**Consequences — stated plainly.**
- **The Stage 2 gate (TEST_PLAN §14) is not met and is waived by the owner**, as G3 was by ADR-036.
  Open at the time of this decision: no backups (ADR-036); the testimonial consent wording is a
  draft (D-07); no legal review of the privacy wording (D-11); T1 not run; Vercel eligibility (Q1)
  and the Atlas tier (Q6) unanswered. The privacy wording was drafted by the developer from what the
  system does, not by a lawyer.
- The privacy page promises deletion. **The promise holds only if the administrator actually
  deletes**: the dashboard makes it possible; nothing makes it automatic.
- Removing the notice is a code change, as ADR-039 intended.

---

### ADR-041 — Enquiries and visit requests can be permanently deleted
**Status:** Accepted · **Date:** 2026-12-21 · **Owner decision** · **Supersedes:** Q11 (archive only) · **Related:** ADR-040

**Context.** Q11 allowed only archiving for enquiries and visit requests. ADR-040 promises that
information is deleted after use, which archive-only could not keep.

**Decision.** An **archived** enquiry or visit request can be permanently deleted by the
administrator: `DELETE /admin/enquiries/:id/permanent` and `/admin/visit-requests/:id/permanent`,
body `{ "confirm": "<id>" }`, `204`. A record must be archived first, mirroring Trash-before-delete
for applications. An audit entry (`enquiry.permanently_deleted`, `visit_request.permanently_deleted`)
records that it happened and nothing the record contained. There is still no Trash for these
records: archive is the recoverable step.

**Consequences.** With no backups (ADR-036) a deleted message is gone for good; the two-step
archive-then-confirm is the only safeguard. TEST_PLAN API-A38 changes from "no delete route" to
the new behaviour.

---

### ADR-042 — Class list confirmed by the school; Nursery 1 and 2 added
**Status:** Accepted · **Date:** 2026-12-21 · **Owner decision on the school's list** · **Resolves:** D-03 (classes)

**Decision.** The school confirmed its classes. Primary, in order: PG, KG1, KG2, **Nursery 1,
Nursery 2**, Basic 1 to Basic 5 (ten). Secondary: JSS1 to JSS3, SS1 to SS3 (six), keeping the JSS
spelling already stored on records, so no stored value changes. The list stays fixed configuration
in `server/src/config/school.ts`.

**Consequences.** Adding classes changes no stored record; existing applications keep their values.
Academic session names are also supplied (2026/2027, current), so D-03 is closed.

---

### ADR-043 — Public site redesign: "Style A, warm and friendly"
**Status:** Accepted · **Date:** 2026-12-22 · **Owner decision** · **Refines:** DESIGN.md §2 and §4.1 · **Related:** DESIGN.md §2.2 (brand, approved 2 Nov 2026)

**Context.** The owner found the first build too plain and asked for a redesign that looks good,
above all on phones. Two home-page styles were drawn on a design canvas
(https://claude.ai/artifact/D1h56WeiaGKqtb4eb4JMrR); on 22 December 2026 the owner chose Style A.

**Decision.**
- Same brand colours (Royal Blue, Deep Navy, Warm Gold, Warm Cream); softer shapes: pill buttons,
  large rounded cards (24–32 px), white cards on cream, a navy top bar and footer.
- Type: **Nunito** (headings) and **Nunito Sans** (body), **self-hosted** from the
  `@fontsource-variable` packages. Not Google's font servers: the CSP allows fonts from `'self'`
  only, and the privacy page promises no third-party tracking.
- Home page: split hero with a photo and an hours card, school facts, three stage cards (Early
  Years, Primary, Secondary — DESIGN §4.1 had two), the proprietor's welcome, live news and
  upcoming events, a gallery strip and an admissions band. Inner pages share a page header band.
- **Photos are slots until the school supplies them**: a tinted box with a label, never a broken
  image or an unlabelled stock picture. Stock images, if used, are recorded and replaced before
  they are relied on (DESIGN §4.1).
- The admin dashboard keeps its layout and gains only the new fonts and colours.

- Small gold text darkens from `#9C6612` to `#8A5A0F` (DESIGN §2.4): the new gold labels sit on
  Pale Gold, where the old shade measured 4.11:1.

**Consequences.** Two client dependencies (fonts; a browser downloads only the scripts it needs,
about 70 KB for both fonts in Latin). No CSP change.

---
