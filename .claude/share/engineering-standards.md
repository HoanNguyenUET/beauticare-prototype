# Engineering Standards

Use these standards for scaffold, code, schema, API, auth, and tests.

## Target Stack

- Next.js App Router
- TypeScript strict
- PostgreSQL via Docker Compose
- Prisma
- Custom auth
- bcrypt
- JWT HttpOnly cookie

Do not introduce another stack without an explicit prompt and a stated migration reason.

## Project Shape

Once scaffolded, prefer a structure that separates domain logic from framework code:

- `app/` for Next.js App Router pages, layouts, route handlers, and app surfaces.
- `src/domain/` for business rules and pure domain functions.
- `src/application/` for use cases/orchestration.
- `src/server/` for auth/session, Prisma access, request context, and server-only adapters.
- `src/ui/` or `src/components/` for reusable presentation components.
- `prisma/` for Prisma schema and migrations.
- `tests/` or colocated `*.test.ts(x)` following repo convention once established.

If the scaffold uses a different convention, follow the established convention while preserving these boundaries.

## TypeScript

- Keep `strict` enabled.
- Avoid `any`; use narrow types, discriminated unions, or `unknown` with validation.
- Make role, lifecycle, payment method, and account-type states explicit enums/unions.
- Keep API response shapes typed.
- Validate untrusted input before it reaches domain logic.

## Money

- Store money as integer USD cent.
- Name fields clearly, for example `amountCents`, `subtotalCents`, `finalTotalCents`.
- Do not store or calculate persisted money as float.
- Format money only at UI/API presentation boundaries.
- Tests must cover rounding and cent-level edge cases for payment, discount, tax, tip, commission, payout, or invoice logic.

## Prisma

- Use Prisma for schema, migrations, and DB access.
- Migration names must be descriptive, for example `add_business_customer_accounts`, not `init2`.
- Do not add Prisma models unless schema/database work is in scope.
- Preserve separate `BusinessAccount` and `CustomerAccount` models.
- Preserve tenant/salon scoping in schema and queries.
- Add indexes/constraints based on access patterns and business invariants, not guesses.
- Avoid destructive migrations unless explicitly requested and backed by a migration plan.

## Auth And Authorization

- Use custom auth with bcrypt password hashing.
- Store JWT in HttpOnly cookie.
- Do not put secrets or sensitive claims in client-accessible storage.
- Business App authorization must follow `ba-auth-matrix.md`.
- Route handlers must derive actor context from the verified session/JWT, not from client-provided role or salon id.
- Owner, Manager, Receptionist, Technician, and Accountant capability differences must be enforced server-side.

## API And Domain Boundaries

- Keep route handlers thin:
  - parse input
  - authenticate
  - authorize
  - call application/domain service
  - return typed result
- Keep business rules in domain/application modules, not React components.
- Do not duplicate Business App and Client App business logic. Share domain services where rules are shared.
- Never trust client-side checks as the only enforcement.

## UI Implementation

- Use server components by default when appropriate.
- Use client components only for interaction/state that requires them.
- Keep form validation consistent between client and server.
- Prefer simple, testable components over large route files.
- Do not add a landing page when the prompt asks for an app feature.

## Naming

- Use domain names from BA docs.
- Do not rename confirmed business concepts for convenience.
- In UI, use Vietnamese labels from UX docs or domain terminology bridge where available.
- In code, prefer precise English identifiers while preserving business meaning.
