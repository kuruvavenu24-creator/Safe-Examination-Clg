# Contributing to SafeExam

Thank you for contributing to SafeExam. Please follow these engineering and security standards on every commit.

---

## Branch & Commit Policy

- Primary branch: `main`
- Use **Conventional Commits** for all commits:
  - `feat(scope): ...` — new user-facing or backend capability
  - `fix(scope): ...` — bug fix or security hardening fix
  - `chore(scope): ...` — build tooling, config, repository setup
  - `docs(scope): ...` — documentation updates
  - `test(scope): ...` — automated test additions or updates
  - `refactor(scope): ...` — code restructuring without behavior changes
- Keep every commit genuine, atomic, and reviewable. Never create empty or artificial commits.

---

## Secret Hygiene (Mandatory)

1. **Never commit credentials or keys:** Do not commit `.env`, `.env.local`, `.env.production`, database passwords, `SESSION_SECRET`, `ENCRYPTION_KEY`, `AUDIT_HMAC_KEY`, `*.pem`, `*.key`, or private evidence files in `storage/`.
2. **Templates only:** Commit only `.env.example` files containing clear `REPLACE_WITH_...` placeholders.
3. **Verify before staging:** Run `git status` and inspect staged files with `git diff --cached` before committing; avoid blind `git add .` if untracked local files exist.

---

## Code & Testing Standards

- Keep code readable, modular, and free of speculative abstractions.
- Enforce authorization independently on the backend (`requireAuth`, role/permission checks, and resource ownership checks).
- Never expose answer keys through student-facing APIs.
- Run relevant type checks, linters, and automated tests before committing code changes, and report actual observed results in `PROJECT_PROGRESS.md`.
