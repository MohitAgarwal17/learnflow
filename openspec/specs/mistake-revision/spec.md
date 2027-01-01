# mistake-revision

## Purpose
Record weak spots and bring them back for spaced revision. Code: `scripts/learnflow-state.js`, `skills/learnflow-test`, `skills/learnflow-revise`.

## Requirements

### Requirement: A repeated mistake is not listed twice
`mistake add` SHALL update the existing item when concept and mistake text match, ignoring case and outer spaces.

#### Scenario: Same mistake again
- **WHEN** a matching mistake is added
- **THEN** the item returns to `needs_revision` with a pass streak of 0

### Requirement: Mastery needs spaced passes
A mistake SHALL become `resolved` after passes on two different days, or with `--resolve`.

#### Scenario: Two passes on one day
- **WHEN** a mistake is passed twice on the same day
- **THEN** it stays `needs_revision`

#### Scenario: Later check
- **WHEN** a mistake is newly resolved
- **THEN** it is due once more 14 days later

### Requirement: Least reviewed comes first
`status` SHALL list due mistakes by review count, lowest first. A missing count is 0.

#### Scenario: Hand-written item
- **WHEN** one due item has no `reviewCount`
- **THEN** it is listed before items that were reviewed
