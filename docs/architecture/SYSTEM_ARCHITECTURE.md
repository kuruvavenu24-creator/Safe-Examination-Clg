# SafeExam System Architecture

## 1. High-Level Overview

SafeExam is structured as a decoupled full-stack web application designed to run locally on Windows 11 and deploy cleanly to separate frontend, backend, database, and private storage targets:

```text
[ Browser Client (React + Vite SPA) ]
   ├── REST HTTPS / JSON + httpOnly Cookie + CSRF Header ──▶ [ Express + TypeScript API ]
   ├── Authenticated Socket.IO (Faculty Live & SOC Feed)  ──▶ [ Socket.IO Room Gateway ]
   └── Browser Screen Capture API (Explicit Consent)      ──▶ [ Multipart Upload + Validation ]
                                                                     │
                             ┌───────────────────────────────────────┴───────────────────────────────────────┐
                             ▼                                                                               ▼
                  [ MySQL 8.0.46 (Prisma ORM) ]                                                [ Private Evidence Storage ]
                  (safeexam_dev / safeexam_shadow)                                             (Local storage/ -> Private S3)
```

---

## 2. Frontend Architecture (`frontend/`)

- **Core Stack:** React 19, Vite 8, TypeScript (strict), Tailwind CSS, React Router, Axios, React Hook Form, Zod, Recharts, Lucide React.
- **Strict Three-Theme System (`data-theme`):**
  1. `student` (Light `#F4F7FF` / `#5277E8`): Public pages, common login/recovery/MFA pages, and Student Portal (`/student/*`).
  2. `faculty` (Light `#F3F5FB` / `#4356C9`): Faculty Portal (`/faculty/*`) and normal Admin management pages (`/admin/dashboard`, `/admin/users`, `/admin/roles`, `/admin/permissions`, `/admin/departments`, `/admin/settings`, `/admin/monitoring-policies`, `/admin/health`).
  3. `security` (Dark `#080F1E` / `#13C8D8`): Security Operations & Forensics (`/security/*`), global audit logs (`/admin/audit-logs`), and security incident overview (`/admin/incidents`).
- **Security Boundaries on Frontend:**
  - Role visibility in the UI is strictly a navigation convenience; all enforcement happens independently on the backend.
  - Only non-secret public variables (`VITE_*`) are allowed in `frontend/.env`.

---

## 3. Backend Architecture (`backend/`)

- **Layered Request Pipeline:**
  `Express Router` -> `Security Middleware (Helmet, CORS, Rate Limit, CSRF, Auth, RBAC/PBAC, Zod Validation)` -> `Controller` -> `Service (Business Logic & Prisma Transactions)` -> `MySQL 8.0.46`.
- **Domain Modules:**
  - `security/`: password hashing, AES-256-GCM encryption, SHA-256 digests, canonical hash-chained audit logs, explainable rule-based risk engine.
  - `proctoring/`: monitoring policies, Screen Capture metadata, storage quotas, upload validation, retention & legal hold enforcement, 3-strike policy evaluation.
  - `forensic/`: evidence registry, authorized evidence streaming, access history logging, SHA-256 verification, chain-of-custody timeline.
- **Real-Time Socket.IO Scope:**
  - Used strictly where live updates are needed (live faculty monitoring dashboards for assigned examinations and live SOC security event feeds).
  - Connections authenticate via session checks and join explicit authorized rooms; student answers and private evidence are never broadcast globally.

---

## 4. Private Storage Architecture (`storage/`)

- Uploaded screenshots and forensic bundles are stored outside public static directories (`storage/` during local development, private object storage in cloud deployment).
- Every stored file receives a randomized UUID storage key, MIME + magic-byte validation, size-cap enforcement, and a SHA-256 hash recorded at ingestion.
- Files are served solely through authenticated, permission-checked endpoints that automatically record an entry in `evidence_access_logs`.
