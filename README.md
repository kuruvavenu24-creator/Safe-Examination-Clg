# SafeExam

**AI-Assisted Cybersecure Online Examination, Proctoring and Digital Forensics Platform**

> **Current Repository Status:** Phase 1 — Milestone 1 (Repository Foundation & Documentation). Application code, database schemas, and UI modules will be added incrementally across upcoming verified milestones (see [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md)).

---

## Overview

SafeExam is a full-stack academic examination and cybersecurity operations platform designed to address four practical challenges in institutional online assessments:

1. **Examination Security:** Role-based access control, protected answer keys (excluded from student APIs), randomized question/option delivery, server-authoritative timing, and configurable attempt limits with duplicate-submission protection.
2. **Transparent Monitoring:** Explicit browser screen-capture permission (`getDisplayMedia`), configurable screenshot intervals (3s / 5s / 10s), storage quotas and retry handling, visibility/focus/fullscreen tracking with a non-punitive three-strike review flag, and exam-page copy/paste event logging.
3. **Digital Forensics & Integrity:** Private evidence storage, SHA-256 integrity digests, evidence access history logs, investigator notes, chain-of-custody timelines, and tamper-evident hash-chained audit logs.
4. **Security Operations & Explainable Analysis:** Failed login monitoring, contextual session telemetry, unauthorized access tracking, incident management, and an **explainable rule-based risk engine** that surfaces triggering events and human-review recommendations.

---

## Technology Stack (Planned & Configured)

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router, Axios, Lucide React, Recharts, React Hook Form, Zod
- **Backend:** Node.js, Express.js, TypeScript, Socket.IO, Helmet, `express-rate-limit`, Zod
- **Database:** MySQL 8.0 + Prisma ORM
- **Testing:** Vitest, React Testing Library, Supertest, plus authorized OWASP ZAP / Burp Suite Community testing

---

## Portal & Three-Theme Design System

SafeExam uses **Option 4: Premium Glassmorphism** with strictly **three** visual themes:

- **Student Theme (Light `#F4F7FF` / `#5277E8`):** Public landing/auth pages and the entire Student Portal (`/student/*`), prioritizing calm readability and distraction-free exam taking.
- **Faculty Theme (Light `#F3F5FB` / `#4356C9`):** Faculty Portal (`/faculty/*`) and normal Administrative Management pages (`/admin/dashboard`, `/admin/users`, `/admin/roles`, `/admin/permissions`, `/admin/departments`, `/admin/settings`, `/admin/monitoring-policies`, `/admin/health`).
- **Security Theme (Dark `#080F1E` / `#13C8D8`):** Security Operations & Digital Forensics (`/security/*`), global audit logs (`/admin/audit-logs`), and security incident overview (`/admin/incidents`).

---

## Repository Structure

```text
Safe-Examination-Clg/
├── frontend/                   # React + Vite + TypeScript SPA
├── backend/                    # Node.js + Express + TypeScript API & Socket.IO
├── database/
│   ├── prisma/                 # Prisma schema and MySQL migrations
│   └── seed/                   # Development-only seed scripts
├── storage/                    # Gitignored private evidence/screenshot storage
├── tests/                      # Frontend, backend, integration & security tests
├── docs/                       # Architecture, API, database, security docs & screenshots
├── .env.example                # Root environment reference (placeholders only)
├── CONTRIBUTING.md
├── PROJECT_PROGRESS.md
└── README.md
```

---

## Local Environment Setup (Windows 11 / PowerShell)

### Prerequisites
- Node.js >= 20 (tested locally on `v24.11.0`) and npm >= 10
- Git
- MySQL Server 8.0+

### Database Prerequisites (Local MySQL 8.0)
1. Ensure the `MySQL80` Windows service is running.
2. Provision dedicated local schemas and a non-root user (`safeexam_app`):
   - Development database: `safeexam_dev`
   - Prisma shadow database: `safeexam_shadow`
   - Application user: `'safeexam_app'@'localhost'` with privileges scoped strictly to `safeexam_dev.*` and `safeexam_shadow.*`.

### Environment Files
Never commit real `.env` files or cryptographic keys. Copy templates locally when configuring services:
- `frontend/.env.example` -> `frontend/.env`
- `backend/.env.example` -> `backend/.env`

---

## Security & Monitoring Limitations (Honest Scope)

- **Browser Screen Capture:** Browser JavaScript cannot silently capture a user's desktop or external applications. Screen capture requires explicit browser permission from the student, captures only the chosen screen/window/tab, and stops immediately if permission is revoked.
- **Clipboard & Activity Monitoring:** Copy/paste tracking applies only to DOM/keyboard events inside the active SafeExam browser tab and **never** captures private clipboard contents or external applications.
- **Three-Strike & IP/Browser Telemetry:** Visibility/focus strikes flag sessions for human faculty review—they do not automatically accuse students of cheating. IP address and browser changes are treated strictly as contextual indicators, never standalone proof of wrongdoing.
- **Hash Chains & SHA-256:** SHA-256 detects post-capture file modification; it does not prove original capture provenance alone. Hash-chained audit logs detect tampering only while verification material/keys remain uncompromised.
- **Explainable Risk Analysis:** Risk scores come from transparent deterministic rules and thresholds—not an unverified machine-learning model—and never trigger automated disciplinary actions.
