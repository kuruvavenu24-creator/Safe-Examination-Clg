# SafeExam Security Architecture

> **Implementation Status:** Phase 1 has established the environment isolation, input validation, Helmet HTTP headers, strict CORS, rate limiting, and non-leaking error handling baseline. Authentication, RBAC, cryptography, audit chains, and forensics modules described as *Planned* below will be implemented incrementally in Phases 3–8.

---

## 1. Secret Management & Environment Isolation

- **Zero secrets in Git:** `.gitignore` excludes `.env`, `.env.*` (with `!.env.example` exceptions), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, and `storage/*`.
- **Template guards (Implemented — `backend/src/config/env.ts`):** Runtime startup validates all environment variables via Zod and refuses to run if `DATABASE_URL`, `SHADOW_DATABASE_URL`, `SESSION_SECRET`, `ENCRYPTION_KEY`, or `AUDIT_HMAC_KEY` still contain `REPLACE_WITH_` placeholders or weak key material.
- **Public frontend variables rule:** Only non-secret `VITE_*` variables are declared in `frontend/src/vite-env.d.ts`, because Vite embeds `VITE_*` values into client-side JavaScript bundles.
- **Least-privilege DB access:** Application connections use dedicated `safeexam_app` credentials scoped to `safeexam_dev` and `safeexam_shadow`—never MySQL `root`.

---

## 2. Transport, Headers & Input Hardening (Implemented Baseline)

- **HTTP Security Headers:** `helmet()` enabled across all routes; `X-Powered-By` disabled.
- **CORS:** Restricted to explicit configured `CORS_ORIGIN` (`http://localhost:5173` locally) with `credentials: true`.
- **Rate Limiting:** Global API rate limiter (`15 min / 300 req` baseline) configured via `express-rate-limit`; dedicated tighter login/reset rate limiters will be added in Phase 3.
- **Request Limits & Validation:** JSON and URL-encoded bodies capped at `1mb` (`express.json` / `express.urlencoded`); `validateRequest` middleware validates `body`, `query`, and `params` with Zod before controllers execute.
- **Safe Error Handling:** `errorHandler` maps operational `ApiError` objects to structured JSON (`{ success: false, error: { code, message } }`) and returns generic `500 INTERNAL_SERVER_ERROR` for unexpected exceptions without exposing stack traces or database URIs.

---

## 3. Authentication & Authorization Model (Planned — Phase 3)

- **Password Hashing:** Argon2id (or properly parameterized bcrypt if native build tooling restricts Argon2id on target hosts). Plaintext passwords are never stored or logged.
- **Stateful Sessions:** Server-tracked `user_sessions` referenced by cryptographically random opaque tokens inside `httpOnly`, `SameSite=Lax`, `Secure` (production) cookies—supporting immediate logout revocation, expiry, and session anomaly review.
- **CSRF Protection:** Cookie-authenticated state-changing requests require matching anti-CSRF validation.
- **Backend-Enforced RBAC + Ownership Scoping:**
  - Every protected endpoint enforces `requireAuth -> requireRole/requirePermission -> resourceOwnershipScope`.
  - **Student scope:** Read/submit only own examination sessions and published results; answer keys (`is_correct`, active-exam `explanation`) stripped in Prisma DTO projections.
  - **Faculty scope:** Access only courses and examinations assigned via `faculty_assignments`.
  - **Security scope:** Access incidents, audit logs, and digital evidence strictly through explicit security permissions.

---

## 4. Cryptography, Audit Logs & Digital Forensics (Planned — Phase 7)

- **AES-256-GCM:** Node `crypto` authenticated encryption using unique 12-byte random IVs/nonces and 16-byte auth tags for sensitive encrypted columns (e.g., MFA secrets) and selected protected forensic records, keyed strictly from `ENCRYPTION_KEY` in `.env`.
- **SHA-256 Integrity:** Computed at upload time for screenshots and registered forensic evidence; re-computed on demand during integrity checks to detect post-capture modification.
- **Tamper-Evident Audit Chain:** Sequential `audit_logs` records compute `current_hash` from `sequence_number`, `previous_hash`, timestamp, actor, action, resource, and canonical JSON payload (optionally keyed/checkpointed with `AUDIT_HMAC_KEY`).

### Honest Cryptographic & Monitoring Limitations
1. **Hash-chain limitation:** A database hash chain detects unauthorized edits only if an attacker cannot rewrite both the table rows and the verification key/external checkpoint. Production deployments should ship audit checkpoints to independent append-only storage.
2. **SHA-256 limitation:** A matching SHA-256 digest proves file bytes match the stored digest; it does **not** independently prove original capture authenticity or student intent.
3. **Browser monitoring limitation:** Browser JavaScript cannot silently monitor desktop apps or external clipboard data. Screen capture uses explicit user permission via the browser Screen Capture API (`getDisplayMedia`) and stops immediately when revoked.
4. **Telemetry & risk scoring limitation:** IP address and browser user-agent changes are weak contextual indicators (mobile roaming, campus NAT, updates), never standalone proof of misconduct. Three-strike visibility warnings and explainable rule-based risk scores strictly support **human review** and never trigger automated cheating verdicts or disciplinary penalties.
