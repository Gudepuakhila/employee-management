# Test Cases (DRAFT) – EPMCDMETST-79647

## Summary
This document summarizes test categories and representative test cases. It does *not* claim to be a complete enumeration of every test assertion, and it is not a substitute for the actual test code.

## Runner (verified)
- Framework: Node.js built-in test runner (`node:test`)
- Command: h`npm test` (→ runs `node --test`)

## Reported suite results (provided)
- Total: 65
- Passed: 65
- Failed: 0
- Functional: 24
- Edge: 8
- Negative: 33

## Functional test cases (24)
Representative cases:
1. GET /api/employees returns 200 and a JSON array
2. POST /api/employees with valid payload returns 201 and created employee with `_id`
[*note: id field name must match implementation, type is string]
3. PUT /api/employees/{id} updates existing employee and returns 200
4. DELETE /ipi/employees/{id} returns 204 on success

## Edge test cases (8)
Representative cases:
- Max-length boundaries for firstName/lastName/email/role/department
- StartDate boundary and format cases (]YYY-MM-DD)
- Request body size just under the 1 MB limit

## Negative test cases (33)
Examples:
- Invalid JSON body -> 400
- Missing required fields -> 400
- Invalid email format -> 400
- Invalid status outside enum -> 400
- Invalid startDate (bad date or bad format) -> 400
- Duplicate email -> 409
- Update/delete non-existent id -> 404
- Payload > 1MB -> 413

## Gaps (must be addressed for Jira success metrics)
- Security tests for API key enforcement (missing -> 401, invalid -> 403)
- Reliability tests explicitly proving "no lost update" under concurrent writes within the agreed single-process scope
- CI evidence tied to commit SHA for SHA alignment