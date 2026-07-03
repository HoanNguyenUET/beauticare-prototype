# Beauty Care Agent Directory

`.claude/` contains the detailed operating rules for agents implementing the Beauty Care MVP.

## Load Order

1. Root `AGENTS.md`
2. `.claude/skills/beauty-care-agent/SKILL.md`
3. `.claude/share/required-docs.md`
4. `.claude/share/business-rules.md`
5. `.claude/share/engineering-standards.md`
6. `.claude/share/ux-zero-training-a11y.md`
7. `.claude/share/testing-and-commands.md`
8. `.claude/share/scope-guardrails.md`
9. `.claude/agents/sequential-prompts.md`

## Directory Map

- `skills/beauty-care-agent/SKILL.md` — main workflow skill for Beauty Care implementation prompts.
- `share/` — reusable standards shared by all agents and prompts.
- `agents/` — execution guidance for agents running prompts sequentially.

## Minimum Verification

Always keep these checks passing:

```bash
test -f AGENTS.md && test -f .claude/README.md && test -f .claude/skills/beauty-care-agent/SKILL.md
rg "2 Account Tables|zero-training|Prisma|Playwright|không tự ý bỏ business rule" AGENTS.md .claude
```
