# Architecture (DATF) — Employee Directory

**Epic:** EPMCDMETST-79647  
**Verified implementation SHA (reference for behavior):** 2ea3ff5631a13bd97b418291a219b8037e0307e1e  
**Deployment:** NOT EXECUTED

---

# 1. System overview
- Single-process Node.js HTTP server (using `built-in node:http`).
- Serves static UI assets from `public/`.
- Exposes REST-like API under `/api` for employee operations.