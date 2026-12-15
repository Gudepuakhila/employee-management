
# Project Plan (v1.3): Employee Directory Hardening
**Jira:** EPMCDMETST-79647 
Confluence:"https://kb.epam.com/spaces/~akhila_gudepu@epam.com/pages/3039626615/EPMCDMETST-78916+78917+78918+-+Export+Soft+Delete+Restore+Audit+Log+-+Technical+Design"


## 0. Overview

**Source requirements (BA output S1–S3):**
- **S1 Reliability:** Serialize writes and use non-blocking persistence (async fs, write queue/mutex, atomic writes).
- **S2 Security:** Protect POST/PUT/DELETE with API key auth, plus basic origin/referrer checks.
- **S3 Quality:** API documentation, core automated tests, and better field-level error UX.

**Assumptions**
- Start date: **Mon 2026-12-21**
- Sprint length: 2 weeks (Mon–Fri)
- Team: 1 BE, 0.5 FE, 0.5–1 QA, 0.2 TL
- Holiday impact (12-25, 01-01) reduces Sprint 1 capacity.

---

## 1. Phases

| Phase | Dates | Objectives | Deliverables |
|---|---|---|---|
| 1. Requirements | 2026-12-21 → 2026-12-22 | Confirm acceptance criteria (AC) for S1–S3; confirm auth rules (header, env var, status codes); confirm test tooling; confirm UI scope | AC sign-off checklist; auth spec; test strategy |
| 2. Design | 2026-12-23 → 2026-12-24 | Async persistence and atomic writes; write serialization; auth middleware and origin rules; field-error contract | Storage design note; security design note; test plan mapped to AC; API docs outline |
| 3. Development | 2026-12-28 → 2027-01-22 | Implement S1, S2, S3 | Updated `db.js`, `server.js`, `public/app.js`; updated README |
| 4. Testing | Continuous; formal pass 2027-01-18 → 2027-01-29 | Automated regression (validation, CRUD, auth, concurrency); manual UI smoke | Test suite and run instructions; test evidence summary |
| 5. Deployment | 2027-02-01 → 2027-02-02 | Release prep, env vars, runbook, rollout | Release notes; deployment checklist and verification results |

---

## 2. Sprint Plan

### Sprint 1: Reliability Foundation (2026-12-21 → 2027-01-01)
**Goal:** Safe async persistence with no lost updates and no corrupt JSON under concurrent writes.

**Planned work (S1):**
- Async fs persistence
- Write queue/mutex and atomic writes
- Initial CRUD and concurrency tests

**Definition of Done**
- No sync file I/O on the write path
- Concurrent write test passes reliably
- No unhandled exceptions under stress

### Sprint 2: Security Controls (2027-01-04 → 2027-01-15)
**Goal:** Protect mutation endpoints with an API key and origin checks, and document usage.

**Planned work (S2):**
- API key middleware
- Configurable origin/referrer enforcement
- Auth tests
- README auth section

**Definition of Done**
- POST/PUT/DELETE require a valid key (when enabled)
- Failed auth never changes data
- Clear error payloads and status codes
- Docs include config and examples

### Sprint 3: Quality Baseline (2027-01-18 → 2027-01-29)
**Goal:** Better maintainability through docs, expanded tests, and improved UI error feedback.

**Planned work (S3):**
- Full API contract docs
- Extended tests: validation edges, 404/405, 409, 500
- UI: field-level errors beyond email (or an error summary)

**Definition of Done**
- README has endpoint contracts and examples
- Tests cover core AC for S1–S3
- UI shows actionable validation messages

---

## 3. Task Breakdown

**Owners:** TL = Tech Lead, BE = Backend, FE = Frontend, QA = QA Engineer. Effort is in ideal person-days.

| WBS | Task | Owner | Effort | Depends on |
|---|---|---|---:|---|
| 1.1 | Requirements workshop; confirm scope S1–S3 | TL + BE + QA | 0.5 | — |
| 1.2 | Decide auth mode (always-on vs env-enabled), header name, 401 vs 403 | TL | 0.5 | 1.1 |
| 1.3 | Confirm test tooling (node only vs jest/supertest) | TL + QA | 0.5 | 1.1 |
| 2.1 | Design async persistence and atomic write (tmp + rename) | BE | 1.0 | 1.1 |
| 2.2 | Design write serialization (in-process mutex/queue) | BE | 0.5 | 2.1 |
| 2.3 | Design field-error response contract | BE + FE | 0.5 | 1.1 |
| 2.4 | Test plan mapped to AC | QA | 1.0 | 1.3 |
| 3.1 | Refactor `db.js` to `fs.promises` | BE | 2.0 | 2.1 |
| 3.2 | Write queue/mutex around create/update/delete | BE | 2.0 | 2.2, 3.1 |
| 3.3 | Atomic writes (temp file, then rename) | BE | 1.0 | 3.1 |
| 3.4 | Regression tests: CRUD, validation, duplicate email (409) | QA + BE | 2.0 | 2.4, 3.1 |
| 3.5 | Test: concurrent writes and JSON integrity | QA + BE | 2.0 | 3.2, 3.3 |
| 4.1 | API key auth middleware for POST/PUT/DELETE | BE | 1.0 | 1.2 |
| 4.2 | Origin/referrer checks (configurable) | BE | 1.0 | 4.1 |
| 4.3 | Auth tests: missing/invalid/valid key; no mutation on failure | QA | 1.5 | 4.1 |
| 4.4 | README auth config and curl examples | BE | 0.5 | 4.1 |
| 5.1 | README full API contract (endpoints, payloads, errors) | BE | 1.0 | 3.1, 4.1 |
| 5.2 | Extend tests: 404/405, 500 behavior, edge validations | QA | 2.0 | 3.4, 4.3 |
| 5.3 | FE: field-level errors for multiple fields | FE | 2.0 | 2.3, 5.1 |
| 6.1 | Code review, refactor, security review checklist | TL | 1.0 | 3.1–5.3 |
| 6.2 | Release prep: env vars, runbook, smoke checklist | BE + QA | 1.0 | 6.1 |
| 6.3 | Deployment and post-deploy verification | BE + QA | 1.0 | 6.2 |

**Total: 25.5 person-days** (parallelizable).

**Mapping:** S1 = 2.1–3.5 · S2 = 4.1–4.4 · S3 = 5.1–5.3 · Cross-cutting = 1.x, 6.x

---

## 4. Timeline and Milestones


| Milestone | Date |
|---|---|
| M0 Kickoff | 2026-12-21 |
| M1 Requirements sign-off | 2026-12-22 |
| M2 Design sign-off | 2026-12-24 |
| M3 Sprint 1 complete (Reliability) | 2027-01-01 |
| M4 Sprint 2 complete (Security) | 2027-01-15 |
| M5 Sprint 3 complete (Quality) | 2027-01-29 |
| M6 Deployment complete | 2027-02-02 |

---

## 5. Resource Plan

| Role | Allocation | Focus |
|---|---|---|
| Backend Dev | 1.0 FTE | Storage hardening, auth middleware, docs, test support |
| QA Engineer | 0.5–1.0 FTE | Automated tests, manual regression, evidence |
| Frontend Dev | 0.5 FTE | UI error handling |
| Tech Lead | 0.2 FTE | Design/AC sign-off, reviews, risk management |

**RACI**

| Area | Responsible | Accountable | Consulted | Informed |
|---|---|---|---|---|
| S1 Persistence | BE | TL | QA | FE |
| S2 Auth/origin | BE | TL | QA | FE |
| S3 Docs/tests/UI | BE / QA / FE | TL | All | Stakeholders |

---

## 6. Risks and Mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| File-based JSON storage only has a single-process lock | Med | High | Serialize and atomically write; document limits; plan a DB migration as a follow-up |
| Concurrency tests are flaky | Med | Med | Use deterministic barriers/mocks instead of sleeps; repeat runs |
| Auth misconfiguration blocks legitimate use | Med | Med | Explicit mode; clear errors; docs and examples |
| Origin checks break non-browser clients or proxies | Med | Med | Make configurable; use an allowlist; disable for server-to-server |
| Docs drift from implementation | Med | Med | Make docs part of DoD; add a PR checklist item |
| Sprint 1 holiday capacity shortfall | High | Med | Narrow Sprint 1 to S1 core; move non-critical tests and docs to Sprints 2/3 |

---

## 7. Decisions

| # | Decision | Outcome |
|---|---|---|
| 1 | Start date | Mon 2026-12-21 |
| 2 | API key mode | Env-enabled. Auth is enforced when `API_KEY` is set. In production, the server fails to start if it isn't set. |
| 3 | Header and status codes | `X-API-Key`. 401 for a missing or invalid key. 403 for a disallowed origin. |
| 4 | Test tooling | Node built-in `node:test` and `fetch`, with no new dependencies |
| 5 | Field-error contract | `400 { "error": "Validation failed", "details": { "<field>": "<message>" } }` |
| 6 | UI auth | API key input stored in `sessionStorage`. For internal use only. |
| 7 | UI scope | Per-field errors for all form fields, plus a summary |
| 8 | Deployment target | <TBD: confirm> |
| 9 | Windows atomic write | Temp file, then rename, with a retry on `EPERM` or `EBUSY` |
