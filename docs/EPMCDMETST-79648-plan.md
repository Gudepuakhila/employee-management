# EPMCDMETST-79648 — Story Implementation Plan

## Objective & scope
Prevent lost updates/corruption in `data/employees.json` under concurrent write requests while keeping the Node server responsive.

**In scope**
- Replace synchronous/unsafe persistence operations with an async, serialized write pipeline.
- Ensure writes are *atomic* (temp file + rename) to avoid partial/corrupt JSON.
- Add concurrency-focused tests proving no lost updates.

**Out of scope**
- Switching to a “real” database (SQLite/Postgres/etc.).
- Multi-process coordination (cluster/distributed locks).

## Work breakdown (tasks → dependencies)
### T1. Design the persistence approach
- Decide on in-process serialization approach:
  - Promise queue (single-writer chain) or mutex.
- Define atomic write approach:
  - Write `employees.json.tmp` in same directory, then `rename()`.

**Dependencies:** none

### T2. Refactor persistence layer (`db.js`) to async + serialized writes
- Use `fs.promises` for read/write.
- Implement a write queue:
  - Ensure only one write happens at a time.
  - Reads may be concurrent, but mutations must serialize around the persisted snapshot.
- Implement atomic write:
  - Write to temp file
  - `fsync` if used (optional)
  - Rename temp → final.

**Dependencies:** T1

### T3. Update API handlers (`server.js`) to await async persistence
- Update create/update/delete paths to await db operations.
- Ensure errors propagate correctly and return consistent status codes.

**Dependencies:** T2

### T4. Add reliability tests (concurrency + regression)
- Add a concurrency test:
  - Issue N concurrent POSTs/PUTs
  - Verify file contains all expected changes and JSON parses.
- Add basic CRUD regression tests.

**Dependencies:** T2, T3

### T5. Documentation note
- Briefly document persistence guarantees and limitations.

**Dependencies:** T2

## Suggested iteration allocation
- **Iteration 1:** T1–T3 (core refactor)
- **Iteration 2:** T4–T5 (proof + docs)

## Effort estimate (rough)
- T1: 0.5 day
- T2: 1.5–2.5 days
- T3: 0.5–1 day
- T4: 1–2 days
- T5: 0.25 day

**Total:** ~3.75–6.75 days

## Risks & mitigations
- **Risk:** Async refactor breaks existing CRUD flows.
  - *Mitigation:* CRUD regression tests + small incremental commits.
- **Risk:** Atomic rename fails if temp file is on different filesystem.
  - *Mitigation:* temp file must be created in the same `data/` directory.
- **Risk:** Process crash mid-write.
  - *Mitigation:* atomic rename ensures old file remains valid.

## Assumptions
- Single Node process instance.
- File system supports atomic rename semantics.

## Definition of Done (phase-based)
- **Design:** agreed approach documented; edge cases considered.
- **Dev:** async db + serialized writes + atomic file writing implemented.
- **Review:** code review completed; no synchronous fs writes on mutation path.
- **Test:** concurrency test passes; CRUD tests pass.
- **Deploy:** `npm start` works unchanged.
- **Docs:** persistence note added/updated.

## Branching & commit conventions
- Branch: `feature/EPMCDMETST-79648-serialized-writes`
- Commit messages: `EPMCDMETST-79648: <message>`

## Traceability matrix
| Story | Design | Code | Test |
|---|---|---|---|
| EPMCDMETST-79648 | `docs/EPMCDMETST-79648-plan.md` | `db.js`, `server.js` | `test/*` (new) |
