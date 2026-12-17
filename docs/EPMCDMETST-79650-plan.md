# EPMCDMETST-79650 — Story Implementation Plan

## Objective & scope
Add baseline API documentation and core automated tests so future changes can be made confidently without regressions.

**In scope**
- Document endpoint contracts (requests, responses, error examples).
- Add a core test suite and `npm test` script.
- Cover behaviors introduced by stories 79648 (concurrency) and 79649 (auth).

**Out of scope**
- Full CI pipeline setup (unless already present).
- Full end-to-end browser automation.

## Work breakdown (tasks → dependencies)
### T1. Decide testing approach
- Prefer Node 18+ built-in `node:test` + `assert`.
- Use Node’s built-in `fetch` for HTTP calls.

**Dependencies:** none

### T2. Build a test harness
- Start the server on an ephemeral port for tests.
- Isolate filesystem state:
  - Use a temp data directory (recommended), or
  - Reset `data/employees.json` between tests.

**Dependencies:** T1

### T3. Implement core API tests
- Read endpoints:
  - GET list returns expected shape.
- Validation/negative cases:
  - 400 on invalid payload
  - 404 for unknown employee ID
- Auth matrix (depends on 79649):
  - 503 when secret missing
  - 401 unauthenticated
  - 403 forbidden
  - 200/201 when authorized
- Concurrency reliability (depends on 79648):
  - Concurrent mutations do not lose updates

**Dependencies:** T2, plus feature dependencies (79648/79649)

### T4. Document API contracts
- Update README with:
  - Endpoint list + methods
  - Request/response examples
  - Error payload examples, including auth errors

**Dependencies:** aligns with T3 (so docs match tests)

### T5. Add developer workflow docs
- Add/confirm `npm test` script in `package.json`.
- Document test run instructions.

**Dependencies:** T3

## Suggested iteration allocation
- **Iteration 1:** T1–T2
- **Iteration 2:** T3–T5

## Effort estimate (rough)
~3–5 dev-days.

## Risks & mitigations
- **Risk:** flaky tests due to shared file state.
  - *Mitigation:* temp directory per test run.
- **Risk:** auth/concurrency stories change behavior.
  - *Mitigation:* keep tests aligned to contracts; update traceability.

## Assumptions
- Node.js 18+ available.

## Definition of Done (phase-based)
- **Design:** test approach documented.
- **Dev:** tests implemented with minimal dependencies.
- **Review:** tests and docs reviewed for correctness.
- **Test:** `npm test` passes locally.
- **Deploy:** no runtime changes required.
- **Docs:** README contains endpoint contracts + error examples.

## Branching & commit conventions
- Branch: `feature/EPMCDMETST-79650-api-docs-tests`
- Commit messages: `EPMCDMETST-79650: <message>`

## Traceability matrix
| Story | Design | Code | Test |
|---|---|---|---|
| EPMCDMETST-79650 | `docs/EPMCDMETST-79650-plan.md` + README | `README.md`, `server.js` (minor if needed) | `test/*` |
