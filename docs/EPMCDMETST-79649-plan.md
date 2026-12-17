# EPMCDMETST-79649 — Story Implementation Plan

## Objective & scope
Protect employee *mutation* endpoints so that only authorized users can create/update/delete employee data.

## Policy requirements (approved)
- If `ADMIN_SECRET` is **not configured** (missing/empty) → **503 Service Unavailable** (fail-closed).
- If request is **unauthenticated** → **401 Unauthorized**.
- If request is **authenticated but not permitted** → **403 Forbidden**.

## Proposed authorization design
### 1) Server-side configured secret
- Environment variable: `ADMIN_SECRET`
- Server must treat missing/empty secret as “mutations disabled” (503).

### 2) Two supported auth mechanisms
A. **Browser UI (no secret in frontend code): server-issued session cookie**
- Add `POST /api/admin/login`:
  - User supplies secret at runtime (e.g., prompt/modal).
  - On success, server sets `HttpOnly` cookie `admin_session=...` (SameSite=Strict).
  - Frontend does *not* store secret in code, config, or localStorage.
- Mutation endpoints accept a valid `admin_session` cookie as authenticated.

B. **CLI/CI usage: header-based secret**
- Support `X-Admin-Secret: <secret>` for curl/integration tests.

### 3) Permission model
- Baseline: single permission level (“admin”).
- **401**: no valid session cookie and no valid header secret.
- **403**: authenticated attempt but not allowed (e.g., wrong secret presented).

## Work breakdown (tasks → dependencies)
### T1. Design decisions and error contract
- Standardize error response payload fields (e.g., `{ error: { code, message } }`).
- Decide session storage approach (in-memory map acceptable for baseline).
- Define cookie properties: `HttpOnly`, `SameSite=Strict`, `Path=/`, `Secure` in HTTPS.

**Dependencies:** none

### T2. Implement auth gating in `server.js`
- Add `POST /api/admin/login`.
- Enforce auth for POST/PUT/DELETE routes:
  1. If `ADMIN_SECRET` missing/empty → 503
  2. Else validate cookie OR header:
     - none → 401
     - wrong/invalid → 403
     - valid → proceed

**Dependencies:** T1

### T3. Support authorized browser operations (UI)
- Add minimal UI workflow:
  - “Admin login” action → prompts for secret → calls `/api/admin/login`.
  - After login, browser mutations succeed using cookie automatically.
- Do not hardcode or persist the secret in frontend.

**Dependencies:** T2

### T4. Tests
- Missing `ADMIN_SECRET` → mutation returns 503.
- No auth (secret configured) → 401.
- Wrong secret → 403.
- Login sets cookie; mutation with cookie succeeds.
- Header secret path works for curl/CI.

**Dependencies:** T2, (T3 for UI-level tests if implemented)

### T5. Documentation
- README: how to configure `ADMIN_SECRET`.
- curl examples for header auth.
- Browser flow description for login + cookie.

**Dependencies:** T2

## Suggested iteration allocation
- **Iteration 1:** T1–T2
- **Iteration 2:** T3–T5

## Effort estimate (rough)
~3–6 dev-days (depends on UI + test coverage depth).

## Risks & mitigations
- **Session resets on restart** (in-memory sessions).
  - *Mitigation:* document behavior; acceptable for baseline.
- **CSRF** concerns for cookie-based auth.
  - *Mitigation:* SameSite=Strict and same-origin UI; document limitations.

## Assumptions
- Single-process runtime.
- App served same-origin with API.

## Definition of Done (phase-based)
- **Design:** error codes/payload and auth rules documented.
- **Dev:** mutation endpoints gated; login endpoint issues session cookie.
- **Review:** security review of cookie/session handling.
- **Test:** 503/401/403 matrix covered.
- **Deploy:** no secret exposed to frontend code; UI supports admin login.
- **Docs:** README updated with examples.

## Branching & commit conventions
- Branch: `feature/EPMCDMETST-79649-protect-mutations`
- Commit messages: `EPMCDMETST-79649: <message>`

## Traceability matrix
| Story | Design | Code | Test |
|---|---|---|---|
| EPMCDMETST-79649 | `docs/EPMCDMETST-79649-plan.md` | `server.js` (+ optional `public/*`) | `test/*` |
