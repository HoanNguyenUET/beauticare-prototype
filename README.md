# Beauty Care Prototype

Next.js App Router scaffold for the Beauty Care MVP.

## Local Setup

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma generate
npm run dev
```

Open:

- `http://localhost:3000`
- `http://localhost:3000/business/login`
- `http://localhost:3000/client/login`
- `http://localhost:3000/api/health`
- `http://localhost:3000/api/debug/db`

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Scope

This scaffold only sets up Next.js, PostgreSQL Docker Compose, Prisma datasource/client
generation, health/debug routes, and portal placeholder routes. Auth, domain Prisma
models, business APIs, seed data, and dashboards are intentionally out of scope for this
prompt.
