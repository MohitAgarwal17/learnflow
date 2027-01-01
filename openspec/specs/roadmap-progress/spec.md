# roadmap-progress

## Purpose
Keep the plan (roadmap) apart from what was done (progress). Code: `scripts/learnflow-state.js`, `skills/learnflow-roadmap`, `skills/learnflow-day`.

## Requirements

### Requirement: Completed days survive roadmap changes
`roadmap set` SHALL reject a roadmap that removes or renames a completed day.

#### Scenario: Completed day renamed
- **WHEN** a new roadmap changes the title of a completed day
- **THEN** the command fails and the old roadmap is kept

### Requirement: Invalid roadmaps are not saved
`roadmap set` SHALL reject a roadmap with no weeks, a week with no days, a duplicate day or a day with no title.

#### Scenario: Duplicate day
- **WHEN** the roadmap lists Week 1 Day 1 twice
- **THEN** the command fails and nothing is written

### Requirement: The next day is the first incomplete one
The script SHALL report the first day in roadmap order that is not completed.

#### Scenario: Day one completed
- **WHEN** `day complete` is run for Week 1 Day 1
- **THEN** Week 1 Day 2 is reported next
