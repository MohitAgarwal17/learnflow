---
name: learnflow-day
description: >
  Run a daily learn-by-building lesson (current day or Week X Day Y) in the
  learner's saved style: explain, parallel example, project task, code review,
  daily check, and progress save. Use for /learnflow-day, "start today's
  lesson", "week 1 day 1", "next day".
argument-hint: "[week <N> day <M>|next]"
---

# LearnFlow Day

`<state>` is `../../scripts/learnflow-state.js`, resolved from the folder holding this SKILL.md (not from the learner's project). Run it from the learner's project.

Deliver one focused lesson for the target Week and Day, following the learner's
saved `profile.json`.

## 1. Load target day & style

1. Run `node "<state>" status` (or read `.learnflow/` + `profile.json`).
2. Pick the requested `Week X, Day Y`, or `current` (next incomplete day) if none was given.
3. If due items exist in `mistakes.json`, weave a 2-minute warm-up recall question before today's concept.

## 2. Teach in the saved style

Follow `profile.sequence` and flags (`explainBeforeCode`, `requireAttemptFirst`,
`hintsBeforeSolution`, `depth`, `customRules`).

For the default `concept-first` style:
1. **What**: clear definition in plain English.
2. **Why**: concrete failure or pain point it solves.
3. **How**: mental model / internals (sized to `profile.depth`).
4. **Parallel example**: a short runnable snippet in a *different* domain (never their project code).
5. **Project connection**: where this fits in their project and what today's slice must achieve.
6. **Your turn**: give the exact task and constraints, then **stop and wait**. Do not write the implementation for them.

## 3. Review, verify, and save

When the learner submits code or an explanation:
1. **Code review**: check correctness, edge cases, and error handling. If `hintsBeforeSolution` is true, give hints first before showing fixed code.
2. **Daily check**: ask 1–3 short questions ("why" or edge-case checks).
3. **Log weak spots**: for any concept they missed or struggled with, run:
   `node "<state>" mistake add --topic "..." --concept "..." --mistake "..." --week <W> --day <D>`
4. **Complete day**: once the implementation and check pass, run:
   `node "<state>" day complete --week <W> --day <D> --note "..." --summary "..."`
   and display the next unlocked Week/Day.
