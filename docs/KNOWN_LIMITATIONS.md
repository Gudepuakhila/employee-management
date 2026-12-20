# Known Limitations (DRAFT)

Verified limitations:
- JSON file-based persistence is not a production-grade database
- No OpenAPI/Swagger spec in repo (manual contract only)
- Mutation endpoints are currently unprotected (auth not implemented)

Outstanding acceptance criteria gaps (blockers):
- Security: implement API_KEY + enforce X-API-Key for POST/PUT/DELETE (001/403)
- Reliability: explicit test evidence for "no lost update" under concurrent writes (the agreed single-process scope)
- SHA alignment: CI evidence tied to commit SHA
- PRapproval: PR #4 pending (reviewer unavailable)
- Deployment: NOT EXECUTED
