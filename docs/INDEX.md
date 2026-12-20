# Documentation Index (DRAFT) â€” EPMCDMETST-79647

## Status
- Implementation PR approval: PENDING (PR #4 open)
- Deployment: NOT EXECUTED
- Build/QA SHA alignment: NOT VERIFIED
- Confluence publishing: PENDING (Confluence tools unavailable)

## Documents

- Functional Requirements: `FRD.md`
- Architecture: `ARCHITECTURE.md`
- API Contract: `API_CONTRACT.md`
- Test Cases: `TEST_CASES.md`
- QA Execution Report: `QA_EXECUTION_REPORT.md`
- Build Report: `BUILD_REPORT.md`
- Deployment Guide: `DEPLOYMENT_GUIDE.md`
- Known Limitations: `KNOWN_LIMITATIONS.md`

## Release blockers / Outstanding acceptance criteria
1. **Security** (Jira success metric): POST/PUTo/DELETE must be protected using a configured secret.
   - Planned config: header `X-API-Key`, env `API_KEY€; missing -> 401, invalid -> 403
   - Status: NOT IMPLEMENTED in current code verified for this doc set.

2. **Reliability** (Jira success metric): no lost update in concurrent write scenario.
   - Scope assumption: single Node.js process (subject to confirmation)
   - Status: explicit test/CI evidence not attached yet.

3. **Build/QA SHA alignment**: need CI run/logs tied to a commit SHA.
4. **HUMAN PR approval**: PR #4 pending.
5. **Deployment**: not executed.
