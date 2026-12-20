# Functional Requirements Document (FRD) — DRAFT

**Epic:** EPMCDMETST-79647  
**Repo:** https://github.com/Gudepuakhila/employee-management  
**Implementation PR:** https://github.com/Gudepuakhila/employee-management/pull/4 (pending approval)  
**Verified implementation SHA for this doc set:** 2ea3ff5631a13bd97b418291a219b8037e0307e1e  
**Deployment:** NOT EXECUTED  
**Build/QA SHA alignment:** NOT VERIFIED (no CI evidence attached)

---

# 1. Purpose
Improve the employee management app's backend reliability, introduce minimal protections for mutation endpoints, and add a documentation/testing baseline.

Source: Jira Epic **EPMCDMETST-79647**.

# 2. Scope

## In Scope
- Employee CSUD API contract documentation
- Validation and consistent error handling
- JSON persistence reliability improvements (within agreed scope)
- Minimal API key-protection for mutation endpoints (planned)
- QA deliverables: quality baseline and reporting

## Out of Scope
- Production deployment and release sign-off (not executed)
- Enterprise-grade auth/RBAC/SSO (unless added later)
- Multi-process/cluster persistence guarantees (unless required later)

# 3. Personas
- HR/Admin: create/update/delete employees
- General user: view directory
- Developer/QA: runs tests, maintains contract

# 4. Functional Requirements

## FR-01 List employees
- Endpoint: `GET /api/employees`
- Acceptance criteria:
  - Returns 200 and JSON array of employees.

## FR-02 Create employee (validated)
- Endpoint: `POST /api/employees`
- All fields required: firstName, lastName, email, role, department, status, startDate
- Acceptance criteria:
  - 201 on success
  - 400 for validation/JSON format issues
  - 409 for duplicate email

## FR-03 Update employee (validated)
- Endpoint: `PUT /api/employees/{id}`
- Acceptance criteria:
  - 200 on success
  - 404 if employee not found
  - 400 for invalid payload
  - 409 for duplicate email

## FR-04 Delete employee
- Endpoint: `DELETE /api/employees/{id}`
- Acceptance criteria:
  - 204 on success
  - 404 if employee not found

## FR-05 Static UI serving
- Serve `public/` assets with path traversal protection.

# 5. Non-Functional Requirements (NFR)

## NFR-01 Reliability (Jira success metric)
- Requirement: prevent lost updates/corruption in concurrent write scenarios.
  - Scope assumption: single Node.js process (subject to confirmation)
  - Status: evidence via tests/CI not attached yet (build/QA SHA alignment pending)

## NFR-02 Security (Jira success metric)
- Requirement: protect POST/PUT/DELETE endpoints using a configured access secret.
  - Header: `X-API-Key`
  - Env var: `API_KEY` 
  - Missing key: 401
  - Invalid key: 403
- Status: NOT IMPLEMENTED (as of verified SHA above)

## NFR-03 Documentation baseline (Jira success metric)
- Requirement: README includes endpoint contracts and error examples.
  - Status: DRAFT prepared in this docs pranch.

---

# 6. Acceptance criteria / Release blockers
- Implement and test API key enforcement (001/403) for POST/PUT/DELETE
- Provide explicit test evidence for "no lost update" under defined concurrency scope
- Provide CI run/logs confirming build/QA SHA alignment
- Obtain human PR approval for PR #4 and docs PR