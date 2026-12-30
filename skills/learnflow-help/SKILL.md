---
name: learnflow-help
description: >
  Quick reference for LearnFlow skills, commands, default teaching loop, and
  portable memory files. One-shot display. Use for /learnflow-help, "learnflow
  help", "how do I use learnflow".
---

# LearnFlow Help

Display this reference card when invoked. One-shot; do not modify state files.

## Skills & Commands

| Command | What it does |
|---------|--------------|
| `/learnflow` | Resume your active course at the next incomplete day, or start a new one. |
| `/learnflow-roadmap` | Build a week/day roadmap from topic, project, and schedule—or adjust deadlines without losing progress. |
| `/learnflow-day` | Run today's (or `week N day M`) lesson in your saved style, review your code, and log progress. |
| `/learnflow-test` | Daily check, weekly cumulative test, or topic quiz; logs weak concepts to `mistakes.json`. |
| `/learnflow-revise` | Spaced revision on logged weak topics and older lessons. |
| `/learnflow-style` | View, switch, or customize your teaching style (`profile.json`) without resetting progress. |
| `/learnflow-help` | This reference card. |

## Default Teaching Loop (`concept-first`)

`What -> Why -> How -> Parallel example -> Project connection -> Your turn -> Code review -> Knowledge check -> Save`

## Where Memory Lives

- **Learning style (global):** `~/.learnflow/profile.json` (or `.learnflow/profile.json` per workspace)
- **Course state (per project):** `.learnflow/courses/<slug>/` (`course.json`, `roadmap.json`, `progress.json`, `mistakes.json`, `sessions/`)
- **Multi-course & portability:** `node "<plugin>/scripts/learnflow-state.js" course list` / `course switch --slug <slug>` / `export --out learnflow-bundle.json`
