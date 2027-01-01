# portability

## Purpose
Move state between tools and keep every tool's rules the same. Code: `scripts/learnflow-state.js`, adapter files in `docs/agent-portability.md`.

## Requirements

### Requirement: A course round-trips through a bundle
`export` then `import` SHALL restore course, roadmap, progress, mistakes and session notes.

#### Scenario: New folder
- **WHEN** a bundle is imported into an empty project
- **THEN** the course becomes active with the same progress

### Requirement: Import does not silently replace work
`import` SHALL need `--force` to replace a course, and SHALL back up what it replaces.

#### Scenario: Course exists
- **WHEN** a bundle for an existing course is imported without `--force`
- **THEN** the command fails

### Requirement: Rule copies match
Every copy of `AGENTS.md` SHALL have the same text.

#### Scenario: One copy drifts
- **WHEN** `npm test` is run
- **THEN** it fails and names the file
