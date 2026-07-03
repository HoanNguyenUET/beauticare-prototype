---
name: beauty-care-agent
description: Repo-local implementation workflow for Beauty Care MVP prompts. Use for every task in /home/howl/beauticare/beauty-care-prototype that involves scaffolding, coding, database work, auth, API routes, UI routes, tests, UX, or agent instructions. Enforces BA docs, business-rule preservation, zero-training Vietnamese UX, Next.js App Router, TypeScript, PostgreSQL, Prisma, custom auth, bcrypt, and JWT HttpOnly cookie standards.
---

# Beauty Care Agent Skill

Use this skill for every implementation prompt in the Beauty Care prototype repo. It makes the BA docs mandatory, prevents accidental MVP scope cuts, and keeps agents aligned on stack, UX, tests, and business rules.

## Core Workflow

1. Read the repo entrypoint: `AGENTS.md`.
2. Read this file completely.
3. Read the shared files required for the current task:
   - Always read `.claude/share/required-docs.md`.
   - Always read `.claude/share/business-rules.md`.
   - Always read `.claude/share/scope-guardrails.md`.
   - Read `.claude/share/engineering-standards.md` before code, schema, auth, API, route, or test changes.
   - Read `.claude/share/ux-zero-training-a11y.md` before any UI, copy, form, navigation, component, or user-facing error change.
   - Read `.claude/share/testing-and-commands.md` before verification or final response.
   - Read `.claude/agents/sequential-prompts.md` when continuing a numbered prompt series or handing work to another agent.
4. Read the mandatory BA docs listed in `.claude/share/required-docs.md`.
5. For feature work, use `/home/howl/beauticare/docs/README.md` to find the domain BRD, stories, requirements/SRS, diagrams, UX IA, UX components, and handoff specs.
6. State or internally lock the exact scope for the current prompt: included, excluded, deferred by docs, and not yet scaffolded.
7. Implement only what the prompt asks for. Do not add hidden schema, API, UI, or feature work.
8. Run required verification from `.claude/share/testing-and-commands.md`.

## Non-Negotiables

- The BA docs are the source of truth. Do not replace confirmed decisions with guesses.
- Confirmed rules are not optional because of MVP pressure; không tự ý bỏ business rule.
- `BusinessAccount` and `CustomerAccount` stay separate. There is no shared platform account.
- The app uses shared backend/data with separate app route surfaces: `/business` and `/client`.
- UI must be Vietnamese, clear, accessible, and zero-training.
- Money is always integer USD cent in storage, APIs, domain logic, tests, and calculations.
- Prisma schema changes require clear migrations and tests when schema work is in scope.

## Decision Rules

- If docs and prompt conflict, stop and report the conflict with concrete file references.
- If the prompt omits a detail that is already decided in docs, use the docs.
- If the prompt omits a detail not decided in docs, choose the smallest conservative default and document it.
- If a requested shortcut breaks a confirmed business rule, do not implement the shortcut as written; explain the conflict and preserve the rule.
- If a task is outside the current prompt scope, do not implement it even if it seems useful.

## Expected Output Discipline

- Keep changes tightly scoped.
- Prefer existing repo patterns once the app exists.
- Do not scaffold Next.js, Prisma, database, API, or UI unless directly requested.
- Before final response, report what changed, what checks ran, and any unavailable checks.
