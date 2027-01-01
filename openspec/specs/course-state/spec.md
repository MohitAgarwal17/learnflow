# course-state

## Purpose
Create, find and switch courses saved in the learner's project. Code: `scripts/learnflow-state.js`. Tests: `tests/state.test.js`.

## Requirements

### Requirement: Courses are not overwritten by accident
The script SHALL refuse to initialise an existing course unless `--force` or `--reset` is given.

#### Scenario: Same course twice
- **WHEN** `course init` is run for a course that exists
- **THEN** the command fails and the saved files do not change

#### Scenario: Start over
- **WHEN** `course init --reset` is run
- **THEN** the old course folder is moved to `.learnflow/backups/`

### Requirement: The course is found from a subfolder
The script SHALL use the nearest parent folder that has `.learnflow/courses`, without climbing into the home folder.

#### Scenario: Run from src
- **WHEN** `status` is run from `src/` inside a project with a course
- **THEN** that course is reported

### Requirement: Writes run one at a time
Commands that change course files SHALL hold a per-project lock while they run.

#### Scenario: Lock already held
- **WHEN** the lock stays held for 10 seconds
- **THEN** the command fails and names the lock folder
