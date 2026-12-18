# SafeExam Database Plan (MySQL 8.0.46 + Prisma ORM)

## 1. Environment & Layout

- **Development database:** `safeexam_dev`
- **Shadow database:** `safeexam_shadow`
- **Application account:** `safeexam_app` (non-root, scoped privileges)
- **Prisma schema & migrations:** `backend/prisma/schema.prisma` and `backend/prisma/migrations/` (placed inside `backend/` so Prisma CLI resolves `backend/package.json` cleanly; see [database/README.md](../../database/README.md)).
- **Baseline model (Phase 1):** `PlatformConfig` (`platform_configs`). Domain tables below will be added incrementally across Phases 3–8.

---

## 2. Planned Normalized Entities (31+ Tables)

### Identity, Sessions & RBAC (Phases 3)
1. `users` — account profile, `password_hash` (Argon2id/bcrypt), `mfa_enabled`, `mfa_secret_encrypted` (AES-256-GCM), lockout fields, `department_id`
2. `roles` — `STUDENT`, `FACULTY`, `ADMIN`, `SECURITY`
3. `permissions` — granular permission codes (`exam:create`, `evidence:read`, `audit:verify`, etc.)
4. `user_roles` — unique `(user_id, role_id)`
5. `role_permissions` — unique `(role_id, permission_id)`
6. `user_sessions` — hashed session token, expiry, revocation timestamp, contextual IP/UA telemetry, MFA verified flag
7. `password_reset_tokens` — hashed reset token, expiry, `used_at`
8. `login_attempts` — email entered, nullable `user_id`, IP, UA, success/failure reason, timestamp

### Academics & Examinations (Phase 4)
9. `departments` — code (unique), name, head user reference
10. `courses` — code (unique), title, `department_id`, semester, active flag
11. `faculty_assignments` — links faculty to assigned courses (`unique(course_id, faculty_id)`) so faculty access is strictly scoped
12. `course_enrollments` — `unique(course_id, student_id)`
13. `monitoring_policies` — `proctoring_enabled`, `capture_interval_sec` (`3 | 5 | 10`), `tab_switch_limit`, `track_copy_paste`, `max_file_size_bytes`, `max_screenshots_per_session`, `retention_days`
14. `examinations` — course, creator, policy, schedule window, duration, `total_marks`, `passing_marks`, `negative_marking_ratio`, **`max_attempts`**, randomization flags, status, result publication flag
15. `examination_students` — `unique(examination_id, student_id)` eligibility assignment
16. `questions` — course, creator, type (`MCQ | MULTI_SELECT | DESCRIPTIVE`), prompt, marks, negative marks, difficulty, topic, explanation
17. `question_options` — question FK, option text, `is_correct` (never exposed in student API DTOs), display order
18. `question_papers` — `unique(examination_id, question_id)`, question order, optional marks override

### Examination Delivery & Results (Phase 5)
19. `examination_sessions` — attempt tracking, server-authoritative deadline, randomized order JSON snapshots, warning count, review flag, unique receipt code
20. `student_answers` — `unique(session_id, question_id)`, selected option IDs / descriptive text, mark-for-review flag, evaluator score/comment
21. `examination_results` — `unique(session_id)`, raw/negative/final score, grade status, publication metadata

### Proctoring, Cybersecurity & Forensics (Phases 6–8)
22. `exam_screenshots` — session/exam/student refs, capture time, private `storage_key`, size, MIME, `sha256_hash`, `upload_status`, `retry_count`, `retention_until`, `legal_hold`, `deleted_at`
23. `activity_events` — `COPY | PASTE | CUT | CONTEXT_MENU | SHORTCUT_BLOCKED | SCREEN_SHARE_GRANTED | SCREEN_SHARE_STOPPED` (no clipboard text stored)
24. `tab_switch_events` — `VISIBILITY_HIDDEN | WINDOW_BLUR | FULLSCREEN_EXIT`, strike number, action taken, debounce tracking
25. `audit_logs` — sequential `sequence_number` (unique), actor, action, resource, status, canonical `details_json`, `previous_hash`, `current_hash`
26. `security_incidents` — unique `incident_code`, severity, status (`NEW | UNDER_REVIEW | INVESTIGATING | RESOLVED | CLOSED`), assignee, explainable `risk_score`, `risk_reasons_json`
27. `digital_evidence` — unique `evidence_code`, incident/exam/session/screenshot links, `sha256_hash`, `storage_ref`, `integrity_status`, `legal_hold`, retention date
28. `evidence_access_logs` — evidence FK, accessor FK, action (`VIEW | DOWNLOAD | VERIFY_HASH | EXPORT`), reason, IP, verification outcome, timestamp
29. `investigator_notes` — incident/evidence timeline notes and authorship
30. `notifications` — user notifications and read state
31. `security_test_results` — authorized security lab run records and findings summaries

---

## 3. Examination Attempt & Concurrency Constraints

To support configurable `max_attempts` while preventing duplicate active sessions and duplicate final submissions:

1. `examination_sessions` includes:
   - `attempt_number INT NOT NULL DEFAULT 1`
   - `UNIQUE(examination_id, student_id, attempt_number)`
   - `is_active_lock BOOLEAN NULL DEFAULT TRUE` with **`UNIQUE(examination_id, student_id, is_active_lock)`**
2. **How MySQL 8.0 enforces single active session:**
   - MySQL permits multiple `NULL` values in a `UNIQUE` index while forbidding duplicate non-`NULL` tuples.
   - An active `IN_PROGRESS` attempt sets `is_active_lock = TRUE`.
   - Concurrent session-creation requests run inside `prisma.$transaction`; MySQL rejects any second `IN_PROGRESS` insert with `P2002` / unique constraint violation, and the service cleanly returns the existing active session.
   - Final submission / auto-submission runs an atomic conditional update (`WHERE id = ? AND status = 'IN_PROGRESS'`) setting `status = 'SUBMITTED' | 'AUTO_SUBMITTED'` and `is_active_lock = NULL`. Concurrent duplicate submit calls match 0 rows and return `409 Conflict` with the existing submission receipt.
   - Once `is_active_lock` becomes `NULL`, a new attempt (`attempt_number + 1`) is permitted only if `completed_attempts < examinations.max_attempts`.
3. `examination_results` enforces **`UNIQUE(session_id)`** so one attempt produces at most one result record.
