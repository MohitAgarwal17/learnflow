---
name: learnflow-test
description: >
  Run a daily concept check, weekly cumulative test, or topic quiz one
  question at a time, and record weak spots into mistakes.json for spaced
  revision. Use for /learnflow-test, "test me", "quiz me", "weekly test".
argument-hint: "[daily|weekly|topic]"
---

# LearnFlow Test

`<state>` is `../../scripts/learnflow-state.js`, resolved from the folder holding this SKILL.md (not from the learner's project). Run it from the learner's project.

Verify real understanding—not passive recognition—and log weak topics without
altering the roadmap.

## Rules

1. **Load state**: run `node "<state>" status` to check completed days and past `dueMistakes`.
2. **Choose scope**:
   - `daily` (default): 3 questions on today's/current lesson (1 concept, 1 "what breaks if...", 1 tiny code/trace question).
   - `weekly`: 5–6 questions spanning the whole current week plus 1–2 past weak items from `mistakes.json`.
   - `topic`: 4–5 questions on the topic the learner names.
3. **One question at a time**: ask one question and wait for the learner's answer before moving on.
4. **Hints before answers**: if an answer is wrong or vague, give one targeted hint and let them retry once before explaining.
5. **Persist weak spots**: for every missed or shaky concept, record it:
   `node "<state>" mistake add --topic "..." --concept "..." --mistake "..." --severity <low|medium|high> --week <W> --day <D>`
6. **Summary**: end with score, concepts nailed, and concepts queued for `/learnflow-revise`.
