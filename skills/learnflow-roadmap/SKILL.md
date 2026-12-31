---
name: learnflow-roadmap
description: >
  Create a persistent week-by-week and day-by-day learn-by-building roadmap from
  topic, project, level, and time constraints, or adjust deadlines without
  erasing completed progress. Use for /learnflow-roadmap, "build my roadmap",
  "adjust my schedule", "I missed a few days".
argument-hint: "[create|adjust|show]"
---

# LearnFlow Roadmap

`<state>` is `../../scripts/learnflow-state.js`, resolved from the folder holding this SKILL.md (not from the learner's project). Run it from the learner's project.

Build the roadmap once, save it, and keep it separate from completed progress.

## Creating a new roadmap

1. Check `node "<state>" status` first. If a roadmap already
   exists for this course, show it and ask whether they want to **adjust**
   future days instead of replacing it.
2. Gather missing inputs in one prompt:
   - Topic & target project
   - Current background/level
   - Hours per day & days per week
   - Target deadline (or number of weeks)
3. Design realistic weeks and days sized to their daily hours:
   - Each day has `{ day, title, concept, projectTask }`.
   - Every week ends with a milestone and a weekly cumulative check.
   - Early days establish fundamentals; later days build real project slices.
4. Persist with:
   - `node "<state>" course init --file - <<'EOF'`, then `{"topic":"...","project":"...","level":"...","hours":1.5,"days-per-week":5,"deadline":"..."}`, then `EOF`
   - Then save the roadmap:
     ```bash
     node "<state>" roadmap set --file - <<'EOF'
     {"weeks":[{"week":1,"goal":"...","days":[{"day":1,"title":"...","concept":"...","projectTask":"..."}]}]}
     EOF
     ```
     Never put learner or lesson text inside command-line quotes: the shell can run it. In PowerShell pipe a `@' ... '@` string, or write the JSON to a file and pass its path to `--file`.
   (In chat-only apps, print the `course.json` and `roadmap.json` for the learner to save.)

## Adjusting an existing roadmap

When the learner's deadline, daily hours, or skipped days change:
- Keep every completed day untouched in `progress.json`.
- Re-slice only the remaining incomplete days into updated weeks/days.
- Send the **whole** roadmap: completed days keep their week, day and title.
- Save with `node "<state>" roadmap set --file - --deadline YYYY-MM-DD <<'EOF'` (same heredoc as above), which preserves `completedDays` and moves `currentWeek`/`currentDay` to the next incomplete day.
