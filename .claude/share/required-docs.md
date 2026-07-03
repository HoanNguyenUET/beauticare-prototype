# Required Docs

These files must be read before coding in this repo.

## Always Read First

1. `/home/howl/beauticare/docs/AGENTS.md`
2. `/home/howl/beauticare/docs/business-app/AGENTS.md`
3. `/home/howl/beauticare/docs/customer-app/AGENTS.md`
4. `/home/howl/beauticare/docs/README.md`
5. `/home/howl/beauticare/docs/requirements/ba-auth-matrix.md`
6. `/home/howl/beauticare/docs/ux/accessibility/a11y-checklist.md`
7. `/home/howl/beauticare/docs/ux/writing/ux-writing-guide.md`

## Domain Docs

Use `/home/howl/beauticare/docs/README.md` to locate domain-specific docs. For implementation prompts, read the relevant:

- BA context section
- Decisions
- BRD
- Stories
- Requirements Spec
- SRS
- Diagrams
- UX IA
- UX component spec
- UX handoff spec

## Required Interpretation

- `/home/howl/beauticare/docs/AGENTS.md` defines platform architecture and shared account invariants.
- `/home/howl/beauticare/docs/business-app/AGENTS.md` defines Business App actors, domains, invariants, and confirmed decisions.
- `/home/howl/beauticare/docs/customer-app/AGENTS.md` defines Customer App behavior. In code routes, the Customer App surface is `/client`.
- `/home/howl/beauticare/docs/requirements/ba-auth-matrix.md` defines role permission behavior for Business App.
- UX writing and accessibility docs apply to every user-facing UI and error.

## Evidence Handling

- Treat `[CONFIRMED]` rules as binding.
- Treat `[DEFERRED]` as out of current MVP unless a prompt explicitly reopens it.
- Treat `[OPEN]`, `[ASSUMPTION]`, and `[INFERRED]` as lower-confidence and avoid hardening them into irreversible architecture without confirmation.
- Do not upgrade evidence tags by yourself.
