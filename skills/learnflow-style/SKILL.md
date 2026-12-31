---
name: learnflow-style
description: >
  View, switch, or customize the learner's persistent teaching style in
  profile.json without affecting roadmaps or completed progress. Use for
  /learnflow-style, "change how you teach me", "show code first", "socratic mode".
argument-hint: "[show|concept-first|examples-first|code-first|socratic|interview|deep-dive|custom]"
---

# LearnFlow Style

`<state>` is `../../scripts/learnflow-state.js`, resolved from the folder holding this SKILL.md (not from the learner's project). Run it from the learner's project.

Let the learner change how LearnFlow teaches at any time—and remember it
separately from their courses.

## Presets

| Preset | Teaching flow |
|--------|---------------|
| `concept-first` *(default)* | What -> Why -> How -> Parallel example -> Project connection -> Your turn -> Review -> Check |
| `examples-first` | Parallel example first -> What -> Why -> How -> Project connection -> Your turn |
| `code-first` | Project task & attempt first -> Review -> What/Why/How debrief |
| `socratic` | Concept prompt -> Guiding questions first -> Parallel example -> Your turn |
| `interview` | Deep What/Why/How + trade-offs & failure modes -> Your turn -> Strict review |
| `deep-dive` | Extended internals + edge cases before parallel example and implementation |

## Workflow

1. **Show current profile**: run `node "<state>" profile get`.
2. **Update style** when requested:
   - Preset switch: `node "<state>" profile set --style <preset>`
   - Custom toggles / rules: `node "<state>" profile set --depth <concise|balanced|deep> --explain-before-code <true|false> --attempt-first <true|false> --hints <true|false>`
   - A rule in the learner's words: send it as JSON so the shell cannot run it:
     `node "<state>" profile set --file - <<'EOF'`, then `{"rule":"..."}`, then `EOF`.
   - A different lesson order: `node "<state>" profile set --sequence <steps>`, a comma-separated list of `what`, `why`, `how`, `parallel-example`, `project-connection`, `student-implementation`, `code-review`, `knowledge-check`, `memory-update`. Use it when they want custom order; the on/off settings alone do not reorder steps.
3. **Never touch course state**: confirm the updated profile and explicitly note that existing roadmaps and completed days remain intact.
4. In chat-only tools without disk access, output the updated `profile.json` block so the learner can carry it into future chats.
