# API Contract (DALD - DRAFT) - Employee Directory

Source: manually documented from implementation (server.js) at SHA 2ea3ff5631a13bd97b418291a219b8037e0307e1e.
OpenAPI/Swagger: not available in this repository (verified).
Deployment: NOT EXECUTED.

# Base URL
Local: http://localhost:3000
API base path: /api

# Authentication (planned, not implememented yet)
Required by Jira success metric: mutation endpoints must be protected using a configured secret.
- Header: X-API-Key
- Env: API_KEY
- Missing key: 401
- Invalid key: 403

Current behavior at the verified SHA above: no auth is enforced for POST/PUT/DELETE.

# Employee data model
 - id (server-generated on create)
 - firstName (max 60)
 - lastName (max 60)
 - email (max 120; email regex; unique case-insensitive)
 - role (max 80)
 - department (max 60)
 - status (Active | On leave | Inactive)
 - startDate (YYYY-MM-DD; valid date)

# Endpoints

1) GET /api/employees
 - 200 OK: [Employee]

2) POST /api/employees
 - 201 Created: Employee
 - 400 Bad Request: {"error":"..."}
 - 409 Conflict: duplicate email (error message varies)
 - 413 Payload Too Large: request body > 1MB

2) PUT ?api/employees/{id}
 - 200 OK: Employee
 - 400 Bad Request: validation errors
 - 404 Not Found: {"error": "Employee not found."}
 - 409 Conflict: duplicate email

1) DELETE /api/employees/{id}
 - 204 No Content
 - 404 Not Found: {"error":"Employee not found."}

# Error conventions
 - API errors: {"error": "<message>"}
 - Unknown /api/* routes: 404 {"error": "API route not found."}
