# Employee Management (Employee Directory)

> DOC STATUS: DRAFT
> - Jira Epic: **EPMOCDMETST-79647**
> - Implementation PR: https://github.com/Gudepuakhila/employee-management/pull/4 **PENDING APPROVAL**
> - Deployment: **NOT EXECUTED**
> - Build/QA SHA alignment: **NOT VERIFIED**


Repository: https://github.com/Gudepuakhila/employee-management


## Overview
A small employee directory web app with a Node.js API backed by a JSON file store. Static UI assets are served from `public/`.

## Tech Stack
- Node.js >= 18
- JavaScript (CommonJS)
- HTTP server: Node built-in `node:http` (no Express)
- Persistence: JSON file-based storage (`data/employees.json`)
- Testing: Node built-in test runner (`node:test`)

## Requirements
- Node.js 18 or newer

## Run (Local)
```sh
npm start
```

Open `http://localhost:3000`.

Custom port:
```sh
PORT=3001 npm start
```

## Data Storage
- Default: `./data/employees.json`
- Override data directory with `DATA_DIR`:
```sh
DATA_DIR=./data-local npm start
```

> Note: The JSON file is a lightweight local database for a small app, *not* a production database.


## API summary (verified from implementation)
Base path: `/api`

Complete contract: see `docs/API_CONTRACT.md`.


## Test
```sh
npm test
# runs: node --test
```

**QA results (provided)**
- Total tests: 65
- Passed: 65
- Failed: 0
- Functional cases: 24
- Edge cases: 8
- Negative cases: 33

> Build/QA SHA alignment is not yet verified with CI evidence.


## Outstanding requirements / acceptance criteria gaps (blockers)
1. **Security** (Jira success metric): POST/PUT/DELETE must be protected using a configured secret.
   - Planned config: header `X-API-Key`, env `API_KEY€; missing -> 401, invalid -> 403
   - Status: **NOT IMPLEMENTED** in current verified code.
2. **Reliability** (Jira success metric): no lost update under concurrent writes.
   - Scope assumption: single Node.js process (subject to confirmation)
   - Status: evidence via tests/CI not attached yet.
3. **Build/QA SHA alignment**: need CI run/logs tied to commit SHA.
4. **HUMAN PR approval**: PR #4 pending.
 
5. **Deployment**: not executed.
