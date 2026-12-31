---
name: learnflow-revise
description: >
  Spaced revision session targeting logged weak topics in mistakes.json and
  older completed lessons, updating review counts and resolving mastered
  concepts. Use for /learnflow-revise, "revise", "review weak topics".
argument-hint: "[topic]"
---

# LearnFlow Revise

`<state>` is `../../scripts/learnflow-state.js`, resolved from the folder holding this SKILL.md (not from the learner's project). Run it from the learner's project.

Turn recorded mistakes into retained skill.

## Workflow

1. **Load due items**: run `node "<state>" status` and inspect `dueMistakes` (weak topics, plus mastered ones due for their one later check; lowest `reviewCount` first).
   - If `dueMistakes` is empty, sample 2–3 concepts from earlier completed weeks in `progress.json` for a retention check.
2. **Drill one concept at a time**:
   - Do not repeat the exact old question; give a fresh angle, bug-hunt snippet, or mini transfer task.
   - Give a hint before revealing the answer.
3. **Update each reviewed mistake**:
   - Passed cleanly: `node "<state>" mistake review --id <id> --outcome pass` (resolves after 2 consecutive passes on different days, or pass `--resolve` if clearly mastered). A newly resolved topic returns once, two weeks later.
   - Still shaky: `node "<state>" mistake review --id <id> --outcome fail` (keeps `needs_revision` and resets pass streak).
4. **End cleanly**: summarize what moved to `resolved`, what stays in `needs_revision`, and suggest the next `/learnflow-day`.
