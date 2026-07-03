# Scope Guardrails

Use these guardrails to avoid mixing future feature work into the current prompt.

## Prompt Scope

- Implement exactly what the prompt asks for.
- If the prompt says a category is out of scope, do not add it.
- If docs contain a future domain that is not requested, do not scaffold it early.
- If a dependency is required for the current task, add only the minimal dependency and explain why.

## Current Setup Prompt Boundaries

For agent-instruction setup prompts:

- Do create repo guidance files.
- Do create `.claude/` organization.
- Do include mandatory doc reading, business-rule checklist, stack standards, UX standards, and command checklist.
- Do not scaffold Next.js.
- Do not create database schema.
- Do not create Prisma models.
- Do not create API routes.
- Do not create UI routes.
- Do not implement auth.
- Do not add package dependencies unless explicitly asked.

## Feature Prompt Boundaries

For future feature prompts:

- Read the domain docs first.
- Confirm public interfaces: route, API shape, schema, permissions, UI states, tests.
- Keep domain logic separate from UI.
- Add only models/routes/components needed for the requested feature.
- Preserve compatibility with already-created schema and routes.
- Avoid broad refactors unless required to preserve business correctness.

## Conflict Handling

Stop and report when:

- The user asks to merge `BusinessAccount` and `CustomerAccount`.
- The user asks to remove a confirmed role.
- The user asks to skip staff phone while creating staff.
- The user asks to bypass server-side role checks.
- The user asks to process real payments instead of manual cash/bank transfer recording for MVP.
- The user asks to store money as float.
- The user asks to use a route shape that breaks `/business` and `/client` separation.

Report the conflict with the relevant doc path and propose the closest compliant implementation.
