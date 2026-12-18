# SafeExam API Conventions & Route Plan

## 1. Base Path & Response Envelope

All REST endpoints are mounted under `/api`.

### Success Envelope
```json
{
  "success": true,
  "message": "OK",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```
(`meta` is included on paginated list responses.)

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": []
  }
}
```
Internal stack traces, SQL errors, and connection URIs are never returned to clients.

---

## 2. Standard Query Parameters

Collection endpoints support:
- `page` (positive integer, default `1`)
- `limit` (integer `1..100`, default `20`)
- `search` (sanitized string filter where applicable)
- `sortBy` & `sortOrder` (`asc | desc`) validated against explicit per-resource allowlists

---

## 3. Planned API Route Groups

| Prefix | Primary Scope | Access Control |
|---|---|---|
| `/api/health` | Service and DB readiness probes | Public (non-sensitive status only) |
| `/api/auth` | Login, logout, session check, password reset, MFA | Public login/reset + authenticated session controls |
| `/api/users` | User lifecycle, lock/unlock, role assignment | Admin permissions |
| `/api/roles` & `/api/permissions` | Role definitions & permission matrix | Admin permissions |
| `/api/departments` & `/api/courses` | Academic structure & faculty assignments | Admin + scoped Faculty |
| `/api/students` | Student dashboard, profile, courses, history, notifications | Student (self-scoped) |
| `/api/faculty` | Faculty dashboard summary, assigned rosters, grading queue | Faculty (assigned courses/exams only) |
| `/api/admin` | Platform settings, health stats, admin overview | Admin permissions |
| `/api/examinations` | Exam CRUD, scheduling, enrollment, question papers | Faculty (assigned) / Admin |
| `/api/questions` | Question bank CRUD (MCQ, multi-select, descriptive) | Faculty (assigned courses) |
| `/api/sessions` | Start/resume exam session, server deadline, submit, receipt | Student (own session only) |
| `/api/answers` | Answer autosave, reconnect sync, faculty evaluation | Student (own active session) / Faculty (assigned) |
| `/api/results` | Score computation, result publication, student result view | Faculty (publish) / Student (own published only) |
| `/api/proctoring` | Monitoring policies, live exam status, manual review flagging | Faculty (assigned) / Admin |
| `/api/screenshots` | Authenticated screenshot upload & authorized private stream | Student (upload own active) / Faculty & Security (scoped) |
| `/api/activity` | Tab visibility, blur, fullscreen, copy/paste event logging | Student (log own active) / Faculty & Security (scoped) |
| `/api/audit` | Query tamper-evident audit logs & run hash-chain verifier | Admin / Security permissions |
| `/api/evidence` | Digital evidence registry, verify SHA-256, access logs, notes | Security / authorized Admin |
| `/api/incidents` | Security incidents, assignment, workflow status, timeline | Security / authorized Admin |
| `/api/security` | SOC dashboard, auth/session analysis, risk scoring, test lab | Security permissions |
| `/api/reports` | Academic, proctoring, and security health reports | Faculty (assigned) / Security / Admin |

---

## 4. Security & Transport Controls

- **Authentication:** `httpOnly`, `SameSite=Lax` (or `Strict` where appropriate), `Secure` (production) session cookies backed by `user_sessions` in MySQL.
- **CSRF Protection:** State-changing cookie-authenticated requests validate an anti-CSRF header/token paired with the session.
- **Validation:** Every request `body`, `query`, and `params` is validated with Zod via `validateRequest` before reaching controllers.
- **Rate Limiting:** Global API rate limiter (`15 min / 300 req` baseline) plus tighter brute-force rate limiters on authentication endpoints.
