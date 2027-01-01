# learning-style

## Purpose
Teaching preferences in `profile.json`, separate from courses. Code: `scripts/learnflow-state.js`, `skills/learnflow-style`.

## Requirements

### Requirement: Changing style keeps progress
`profile set` SHALL change only the profile.

#### Scenario: Switch preset
- **WHEN** the style is changed to `socratic`
- **THEN** completed days and roadmap stay the same

### Requirement: A project profile wins
The script SHALL use `.learnflow/profile.json` when it exists, otherwise `~/.learnflow/profile.json`.

#### Scenario: Both exist
- **WHEN** `profile get` is run
- **THEN** the project profile is returned

### Requirement: Only known profile fields are used
The script SHALL ignore unknown fields and fields of the wrong type.

#### Scenario: Wrong type
- **WHEN** `depth` is a number
- **THEN** the default depth is used
