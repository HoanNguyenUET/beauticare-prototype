# Sequential Prompt Runbook

Use this when prompts are executed one after another by different agents or sessions.

## Start Of Each Prompt

1. Read root `AGENTS.md`.
2. Read `.claude/README.md`.
3. Read `.claude/skills/beauty-care-agent/SKILL.md`.
4. Read all required shared files for the task.
5. Read mandatory BA docs from `.claude/share/required-docs.md`.
6. Inspect the repo state before editing.
7. Identify files from earlier prompts and avoid overwriting unrelated work.

## Planning Before Editing

For each prompt, establish:

- Current prompt goal.
- In-scope deliverables.
- Out-of-scope items.
- Required BA docs and domain docs.
- Business rules touched by the prompt.
- Files expected to change.
- Commands expected after completion.

Do not ask the user where obvious files or docs are located. Discover them from the repo and `/home/howl/beauticare/docs`.

## During Implementation

- Keep edits small and scoped.
- Preserve previous prompt outputs unless the current prompt explicitly changes them.
- Use existing project conventions once scaffolded.
- Do not silently change architecture from previous prompts.
- When adding schema/API/UI, ensure tests and docs match the prompt acceptance criteria.
- Keep route surfaces separate: `/business` and `/client`.

## Handoff Between Prompts

End with:

- Files changed.
- Checks run.
- Checks not run and why.
- Any known assumptions.
- Any BA conflict or deferred item.

Never say a feature is complete if required checks were skipped without explanation.
