# Deployment Guide (DRAFT) - Employee Directory

Status: DESPOYMNT NOT EXECUTED (do not claim release).

---

# Local run

Prereq: Node.js >= 18

npm start

Open: http://localhost:3000

# Configuration

- PORT: listen port (default 3000)
- DATA_DIR: data directory for employees.json

# Production considerations (not executed)

- Run behind TLS (e.g. reverse proxy)
- Use a persistent volume for DATA_DIR (data)
- Implement API key auth before exposing POST/PUT/DELETE
- Define backup/restore procedures for the JSON data file

# Release gates before any deployment

- Security: implement X-API-Key / API_KEY enforcement with 401/403 behavior
 - Reliability: evidence of no lost update under defined single-process concurrency scope
- SHA alignment: CI evidence tied to commit SHA
- Human PR approvals completed
