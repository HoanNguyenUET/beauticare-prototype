# Testing And Commands

Run the checks that match the repo state and the work performed. If a check cannot run because the project is not scaffolded yet, say that in the final response.

## Always Required For Agent Instruction Changes

```bash
test -f AGENTS.md && test -f .claude/README.md && test -f .claude/skills/beauty-care-agent/SKILL.md
rg "2 Account Tables|zero-training|Prisma|Playwright|không tự ý bỏ business rule" AGENTS.md .claude
```

## Standard App Checks Once Scaffolded

```bash
npm run lint
npm run build
npm run test
npx playwright test
```

If the repo defines a typecheck script, run it too:

```bash
npm run typecheck
```

## Test Standards

- Vitest for domain logic and application services.
- React Testing Library for components.
- Playwright for primary user flows.
- Unit-test pure business rules, especially auth, permission, staff lifecycle, tenant scoping, money, payment, discounts, tax, commission, and booking availability.
- Component tests should verify visible labels, error states, disabled states, and role-specific rendering.
- Playwright tests should cover the main user path for the implemented feature, not every edge case.

## Verification Discipline

- Run targeted tests during implementation when possible.
- Run broader checks before final response when the project exists.
- Do not claim tests passed unless the command ran successfully.
- If a command fails, report the command and the relevant failure.
- If no package scaffold exists, do not invent lint/build/test results.
