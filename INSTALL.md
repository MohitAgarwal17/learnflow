# Install

LearnFlow works across coding agents and chat UIs. Most agents read [`AGENTS.md`](AGENTS.md) directly; the `skills/` folder holds the full behavior. Which files map to which host: [docs/agent-portability.md](docs/agent-portability.md).

## Antigravity CLI & App

```bash
agy plugin install <path-or-repo-url>
```

Installs the 7 skills, converts `commands/*.toml` into slash commands (`/learnflow`, `/learnflow-roadmap`, `/learnflow-day`, `/learnflow-test`, `/learnflow-revise`, `/learnflow-style`, `/learnflow-help`), and loads `rules/AGENTS.md` when enabled. For standalone workspace rules in Antigravity IDE, copy [`AGENTS.md`](AGENTS.md) (or [`.agents/rules/learnflow.md`](.agents/rules/learnflow.md)) into your project.

## Claude Code

```text
/plugin marketplace add <owner>/learnflow
/plugin install learnflow@learnflow
```

## Codex

```bash
codex plugin marketplace add <owner>/learnflow
codex plugin add learnflow@learnflow
```

## Gemini CLI & Qwen Code

```bash
gemini extensions install <path-or-repo-url>
```

Loads `AGENTS.md` as context (`gemini-extension.json`), registers `commands/*.toml`, and loads `skills/`.

## Cursor, Windsurf, Cline, GitHub Copilot, Kimi, Qoder, OpenCode

- **Cursor:** copy [`.cursor/rules/learnflow.mdc`](.cursor/rules/learnflow.mdc) into `.cursor/rules/` (or keep `AGENTS.md` at repo root).
- **Windsurf:** copy [`.windsurf/rules/learnflow.md`](.windsurf/rules/learnflow.md) into `.windsurf/rules/`.
- **Cline:** copy [`.clinerules/learnflow.md`](.clinerules/learnflow.md) into `.clinerules/`.
- **GitHub Copilot:** copy [`.github/copilot-instructions.md`](.github/copilot-instructions.md) into `.github/`.
- **OpenCode:** copy `.opencode/command/*.md` and `skills/` into your project or global OpenCode config.

## ChatGPT, Claude.ai, Gemini (Web / Chat-only)

1. Paste [`AGENTS.md`](AGENTS.md) (plus the `skills/*/SKILL.md` files or ZIP) into your Custom GPT, Claude Project/Skill, or Gemini Gem instructions.
2. Start a session or paste your exported JSON bundle (`node scripts/learnflow-state.js export --out bundle.json`).
3. At the end of a chat-only session, save the updated JSON the assistant outputs so your next session resumes cleanly.
