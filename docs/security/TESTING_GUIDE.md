# SafeExam Security Testing Guide

> **Authorization Boundary:** All security testing tools and scripts documented here must be run **exclusively** against your own local SafeExam instance (`http://localhost:5173` and `http://localhost:4000`). Never scan or test third-party systems.

---

## 1. Automated Security Regression Tests (Vitest + Supertest)

Security boundary tests live alongside feature suites and inside `tests/security/` and verify:
- Environment placeholder & weak-key rejection (`backend/tests/health.test.ts` — implemented)
- Helmet headers and non-leaking 404/500 responses (`backend/tests/health.test.ts` — implemented)
- Broken access control / IDOR checks across roles (Phases 3–9)
- Answer-key exclusion on student APIs (Phases 4–5)
- Upload MIME/magic-byte & quota rejection (Phase 6)
- Tamper detection on modified evidence and audit chains (Phase 7)
- Rate-limiting & validation boundaries (Phases 3 & 9)

---

## 2. Manual & Interactive Local Verification

### Burp Suite Community Edition (Local Proxy)
- Configure browser proxy to `127.0.0.1:8080` while running local `frontend` and `backend`.
- Inspect login, exam-start, answer-save, and evidence-fetch requests to confirm:
  - `httpOnly` and `SameSite` flags on session cookies
  - Anti-CSRF header rejection when missing or mismatched
  - Student tokens receive `403` when replayed against faculty, admin, or peer session IDs
  - No `is_correct` answer flags appear in any student question response

### OWASP ZAP (Local Baseline Scan)
- Run passive/baseline checks against `http://localhost:4000/api/health` and `http://localhost:5173` only after Phase 3 authentication endpoints exist.
- Export findings summaries into the Security Testing Lab (`security_test_results`) and fix any high/medium confirmed issues with regression tests.
