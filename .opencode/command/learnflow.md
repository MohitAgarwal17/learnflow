---
description: Resume or start a LearnFlow learn-by-building course
---

Load LearnFlow state from .learnflow/ and ~/.learnflow/profile.json (via `node scripts/learnflow-state.js status` if shell is available, or ask for the exported JSON bundle). If a course exists, show Week/Day, % complete, active learning style, and due mistakes, then continue without regenerating the roadmap. If no course exists, ask only missing onboarding details (topic, project, level, hours/day, days/week, deadline). $ARGUMENTS
