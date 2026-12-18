# SafeExam Threat Model

## 1. Key Assets

1. **Examination Confidentiality:** Unpublished question banks, active exam papers, and answer keys (`is_correct`, solutions).
2. **Assessment Integrity:** Student answers, submission finality, server-authoritative timers, evaluation marks, and published results.
3. **Authentication & Session Tokens:** Password hashes, MFA secrets, session cookies, password reset tokens.
4. **Forensic Evidence & Audit Trails:** Proctoring screenshots (`storage/`), SHA-256 hashes, `audit_logs` hash chain, `evidence_access_logs`, investigator notes.
5. **Infrastructure & Credentials:** `safeexam_dev` / `safeexam_app` credentials and cryptographic keys (`SESSION_SECRET`, `ENCRYPTION_KEY`, `AUDIT_HMAC_KEY`).

---

## 2. Threat Actors

- **Dishonest Examinee:** Attempts to extract answer keys from API payloads, extend exam deadlines client-side, submit duplicate attempts, access peer sessions (IDOR), or evade browser monitoring.
- **Unauthorized External Attacker:** Attempts brute-force credential stuffing, SQL injection, XSS, CSRF, or path traversal against upload/download endpoints.
- **Curious / Compromised Insider (Student, Faculty, or Privileged User):** Attempts cross-course snooping, unauthorized result tampering, unlogged evidence viewing, or audit log modification.

---

## 3. Threat Scenarios & Mitigations

| ID | Threat Scenario | Planned / Implemented Mitigation | Verification |
|---|---|---|---|
| **T1** | Student inspects network payload to extract MCQ answer keys | Prisma projections omit `is_correct` and active explanations on all student routes | Supertest student-API payload assertion |
| **T2** | IDOR: User accesses another student's session, receipt, or unassigned faculty course | Backend `requireAuth` + ownership / `faculty_assignments` check on every query | Supertest cross-tenant access tests (`403`) |
| **T3** | Client timer tampering or duplicate click submitting an exam twice | Server computes `server_deadline_at`; MySQL `is_active_lock` unique guard + transactional `WHERE status='IN_PROGRESS'` check | Concurrency & deadline Supertest tests |
| **T4** | Malicious file upload or public exposure of screenshots | Magic-byte & MIME allowlist (`webp`/`jpeg`/`png`), size/quota caps, UUID paths outside web root, authenticated streaming | Upload validation & unauthorized fetch tests |
| **T5** | Brute-force login or credential stuffing | Express rate limiters + DB progressive throttling + audit logging of failed attempts | Rate-limit & lockout integration tests |
| **T6** | Tampering with audit logs or stored evidence | Canonical SHA-256 hash chaining across `audit_logs` + SHA-256 digest checks on evidence + mandatory `evidence_access_logs` | Tamper-detection tests modifying DB/file byte |
| **T7** | SQL Injection or Stored XSS | Prisma parameterized queries only + Zod input validation + React output escaping + Helmet CSP | Security regression tests + local OWASP ZAP scan |

---

## 4. Residual Risks & Boundaries

- **Endpoint Compromise on Student Device:** A browser-based exam platform cannot inspect OS-level processes, secondary physical devices, or external cameras/monitors outside explicit browser Screen Capture API scope.
- **Shared Database/Key Host Compromise:** While local development hosts the API and MySQL on the same machine, compromising the host OS grants access to both `.env` keys and `safeexam_dev`; production deployments must isolate secret management and ship external audit checkpoints.
- **False Positives in Telemetry:** Browser focus changes, network drops, and IP changes happen legitimately; SafeExam mitigates false accusations by treating telemetry strictly as decision support for human faculty/security review.
