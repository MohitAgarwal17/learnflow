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
   Test only what has been taught. If `lastCompleted` is null, say there is nothing to test yet.
   - `daily` (default): 3 questions on the `lastCompleted` lesson (1 concept, 1 "what breaks if...", 1 tiny code/trace question).
   - `weekly`: 5–6 questions spanning the completed days of the `lastCompleted` week plus 1–2 past weak items from `mistakes.json`.
   - `topic`: 4–5 questions on the topic the learner names.
3. **One question at a time**: ask one question and wait for the learner's answer before moving on.
4. **Hints before answers**: if an answer is wrong or vague, give one targeted hint and let them retry once before explaining.
5. **Record results**: for every past weak item you asked about, run `node "<state>" mistake review --id <id> --outcome <pass|fail>`.
6. **Persist new weak spots**: for every other missed or shaky concept, run the command below. Before adding, read `.learnflow/courses/<activeCourse>/mistakes.json`. If it is the same mistake in other words, copy its `concept` and `mistake` text exactly, so it is updated instead of listed twice.
   ```bash
   node "<state>" mistake add --file - <<'EOF'
   {"topic":"...","concept":"...","mistake":"...","severity":"medium","week":1,"day":1}
   EOF
   ```
   Never put learner or lesson text inside command-line quotes: the shell can run it. Send it as JSON with a quoted heredoc, as shown (in PowerShell pipe a `@' ... '@` string, or write the JSON to a file and pass its path to `--file`).
7. **Summary**: end with score, concepts nailed, and concepts queued for `/learnflow-revise`.
