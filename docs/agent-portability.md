# Agent Portability

LearnFlow follows Ponytail's adapter rule: `skills/` and `AGENTS.md` hold the single source of truth; host files are thin adapters.

## Supported Hosts

| Host | Files | Notes |
|------|-------|-------|
| Antigravity CLI / App | `plugin.json`, `rules/AGENTS.md`, `skills/`, `commands/` | `agy plugin install` installs skills, converts `commands/*.toml`, and loads `rules/AGENTS.md`. |
| Antigravity IDE | `AGENTS.md`, `.agents/rules/learnflow.md` | Reads `AGENTS.md` at repo root or `.agents/rules/` as always-on rules. |
| Claude Code | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `skills/`, `commands/` | Installs skills and slash commands. |
| Codex | `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `skills/`, `AGENTS.md` | Loads `AGENTS.md` + `skills/`. |
| Gemini CLI / Qwen Code | `gemini-extension.json`, `AGENTS.md`, `commands/`, `skills/` | `contextFileName` points at `AGENTS.md`; reuses `commands/*.toml` and `skills/`. |
| OpenCode | `.opencode/command/`, `skills/`, `AGENTS.md` | Registers `/learnflow*` commands and auto-loads `AGENTS.md`. |
| Kimi Code | `.kimi-plugin/plugin.json`, `AGENTS.md`, `skills/` | `systemPromptPath` injects `AGENTS.md`; skills double as slash commands. |
| Qoder | `.qoder-plugin/plugin.json`, `.qoder/rules/learnflow.md`, `skills/`, `AGENTS.md` | Loads rules + `skills/`. |
| Devin CLI | `.devin-plugin/plugin.json`, `skills/` | Exposes skills as `/learnflow:<skill>`. |
| Cursor | `.cursor/rules/learnflow.mdc`, `AGENTS.md` | Always-apply rule aligned with `AGENTS.md`. |
| Windsurf | `.windsurf/rules/learnflow.md` | Workspace rule aligned with `AGENTS.md`. |
| Cline | `.clinerules/learnflow.md`, `skills/`, `AGENTS.md` | Workspace rule + `skills/`. |
| GitHub Copilot | `.github/copilot-instructions.md` | Repository instruction file aligned with `AGENTS.md`. |
| ChatGPT / Claude.ai / Gemini Web | `AGENTS.md`, `skills/*/SKILL.md`, exported JSON bundle | Paste instructions + import/export JSON via `scripts/learnflow-state.js export`. |

## Portable Behavior

- `skills/learnflow/SKILL.md`: session resume, onboarding, anti-spoiler orchestration
- `skills/learnflow-roadmap/SKILL.md`: create and adjust week/day roadmaps without losing progress
- `skills/learnflow-day/SKILL.md`: daily lesson in saved style + code review + completion
- `skills/learnflow-test/SKILL.md`: daily/weekly/topic testing + weak-spot logging
- `skills/learnflow-revise/SKILL.md`: spaced revision on `mistakes.json`
- `skills/learnflow-style/SKILL.md`: view/switch/customize persistent learning style (`profile.json`)
- `skills/learnflow-help/SKILL.md`: one-shot reference card
- `scripts/learnflow-state.js`: zero-dependency state engine for `.learnflow/` JSON files
