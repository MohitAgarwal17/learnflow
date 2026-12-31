# Contributing to LearnFlow

Thanks for helping. Small, focused pull requests are easiest to review.

## Setup

You need Git and Node.js 18 or newer. There is nothing to install.

```bash
git clone https://github.com/MohitAgarwal17/learnflow.git
cd learnflow
npm test
```

To contribute, fork the repo on GitHub and clone your fork instead.

## Where things live

| Path | What it is |
|------|------------|
| `skills/*/SKILL.md` | How each command behaves |
| `AGENTS.md` | The core rules shared by every AI tool |
| `scripts/learnflow-state.js` | Reads and writes the learner's saved state |
| `commands/`, `.opencode/command/` | Thin slash-command wrappers |
| `tests/` | Tests, run by `npm test` |
| [`docs/agent-portability.md`](docs/agent-portability.md) | Which file each AI tool reads |

## Rules

- **No dependencies.** Use the Node.js standard library.
- **Never lose learner data.** Anything that overwrites or removes saved work must keep a backup.
- **Accept incomplete files.** Learners and other AI tools may edit the JSON by hand.
- **Test behaviour changes.** A bug fix comes with a test that fails without it.
- **Teach, don't solve.** Skills must let the learner write the core code first.

## Common changes

**Editing `AGENTS.md`:** copy the same text into `rules/AGENTS.md`, `.agents/rules/learnflow.md`,
`.clinerules/learnflow.md`, `.windsurf/rules/learnflow.md`, `.qoder/rules/learnflow.md`,
`.github/copilot-instructions.md` and `.cursor/rules/learnflow.mdc` (keep the header at the top of
the `.mdc` file). `npm test` fails if any copy differs.

**Adding a skill:** add `skills/<name>/SKILL.md`, `commands/<name>.toml` and
`.opencode/command/<name>.md`. Update the skill counts in `tests/commands.test.js` and the command
lists in `README.md`, `INSTALL.md`, `AGENTS.md` and `skills/learnflow-help/SKILL.md`.

**Releasing a new version:** change `version` in `package.json`, `plugin.json`,
`gemini-extension.json` and the `plugin.json` inside `.claude-plugin/`, `.codex-plugin/`,
`.devin-plugin/` and `.qoder-plugin/`.

## Sending a pull request

1. Create a branch: `git checkout -b fix/short-name`
2. Make the change and run `npm test`.
3. Commit with a short prefix: `fix:`, `feat:`, `docs:` or `test:`.
4. Push and open a pull request. Say what was wrong and how you checked the fix.

Found a bug? Open an issue with the command you ran, what you expected and what happened.

Contributions are released under the [MIT License](LICENSE).
