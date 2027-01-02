# LearnFlow

*Learn a topic by building a real project—and remember your roadmap, progress, weak spots, and learning style across sessions and AI tools.*

LearnFlow is a portable, local-first AI plugin structured like [Ponytail](https://github.com/DietrichGebert/ponytail): one set of `skills/` + `AGENTS.md` instructions, thin adapters for major AI assistants, and a zero-dependency Node.js state helper (`scripts/learnflow-state.js`) so your learning history never gets overwritten when you open a new chat or switch your teaching style.

If LearnFlow helps you, please support it with a ⭐ [star on GitHub](https://github.com/MohitAgarwal17/learnflow) so it can reach more learners.

## Default learning loop (`concept-first`)

1. **What** are we learning?
2. **Why** does it matter?
3. **How** does it work under the hood?
4. **Parallel example** (small, outside your project—never spoils your code)
5. **Project connection** (where it fits in your build)
6. **Your turn** (you write the core logic; the AI waits)
7. **Code review** (hints before solutions)
8. **Knowledge check** (1–3 recall questions)
9. **Memory update** (saves completed day and any `needs_revision` mistakes)

Want code first, examples first, Socratic questioning, or interview depth? Run `/learnflow-style`—it updates `profile.json` without touching your course roadmap or completed days.

## Skills & Commands

| Command | Purpose |
|---------|---------|
| `/learnflow` | Resume your active course at the next incomplete day, or start a new one. |
| `/learnflow-roadmap` | Build a week-by-week, day-by-day roadmap once, or adjust deadlines while keeping completed work. |
| `/learnflow-day` | Teach a specific or current `Week X, Day Y`, review your attempt, and mark it done. |
| `/learnflow-test` | Daily checks, weekly cumulative tests, or topic quizzes; logs weak concepts to `mistakes.json`. |
| `/learnflow-revise` | Spaced revision on logged weak spots and older completed lessons. |
| `/learnflow-style` | View, switch, or customize your persistent teaching style (`profile.json`). |
| `/learnflow-help` | One-shot quick reference card. |

## Local Memory Layout

```text
~/.learnflow/profile.json               # Learning style (follows you across projects)
<project>/.learnflow/
├── active.json                         # Active course slug
└── courses/<slug>/
    ├── course.json                     # Topic, project, level, hours/day, deadline
    ├── roadmap.json                    # Planned weeks and days
    ├── progress.json                   # Completed days and current pointer
    ├── mistakes.json                   # Weak concepts (needs_revision / resolved)
    └── sessions/week-X-day-Y.md        # Short session summaries
```

No backend, database, or cloud account required. Use `node scripts/learnflow-state.js export --out bundle.json` to carry your state into ChatGPT, Claude web, or Gemini web.

## Install

Claude Code:

```text
/plugin marketplace add MohitAgarwal17/learnflow
/plugin install learnflow@learnflow
```

- **Antigravity CLI:** `agy plugin install https://github.com/MohitAgarwal17/learnflow` (also copy `AGENTS.md` into your project for workspace rules, or install the plugin with `rules/AGENTS.md`)
- **Claude Code / Codex / Gemini CLI / Cursor / ChatGPT / Gemini web:** see [INSTALL.md](INSTALL.md) and [docs/agent-portability.md](docs/agent-portability.md).

## Worked Example & Tests

- See [examples/spring-boot-code-judge/](examples/spring-boot-code-judge/) for a complete sample state (Spring Boot + Async Code Judge).
- Run `npm test`. To help out, see [CONTRIBUTING.md](CONTRIBUTING.md).

New here? Start with a [good first issue](https://github.com/MohitAgarwal17/learnflow/contribute). The behaviour is specified in [openspec/specs/](openspec/specs/).
