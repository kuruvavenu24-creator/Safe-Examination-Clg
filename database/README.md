# Database Layout Decision

Prisma schema and migrations live at `backend/prisma/` (`backend/prisma/schema.prisma` and `backend/prisma/migrations/`), while `database/seed/` stores development-only seeding utilities and documentation.

## Technical Reason

Prisma CLI (`prisma generate`) inspects the nearest ancestor `package.json` relative to `schema.prisma` to locate `@prisma/client`. Placing `schema.prisma` under `database/prisma/` caused Prisma to resolve the root coordinator `package.json` instead of `backend/package.json` and attempt to install packages into a root `node_modules/` directory. Keeping `schema.prisma` inside `backend/prisma/` ensures Prisma always resolves `backend/package.json`, `backend/node_modules/@prisma/client`, and `backend/.env` cleanly without extra configuration workarounds.
