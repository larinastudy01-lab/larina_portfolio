---
id: exploration-and-evidence
title: Exploration needs an evidence trail
summary: Why a recommendation score, a task difficulty and a learning outcome are different quantities.
created: '2026-12-09'
updated: '2026-12-09'
tags: [AI, Software Engineering]
maturity: Seedling
publish: true
status: published
projects: [executive-function]
references:
  - title: EF Forest UCB1 documentation
    url: https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md
---
## A recommendation is a decision

Generic UCB1 combines an observed mean reward with an exploration bonus. An untried option must be handled explicitly before its denominator can be used.

```text
score(i) = mean_reward(i) + sqrt(2 * ln(total_selections) / selections(i))
```

The Lab uses synthetic rewards to teach this principle. It does not reproduce EF Forest's reward calibration or demonstrate an effective intervention.

## Preserve the context

Record the candidate options, selection, task configuration and later feedback. [[behavior-before-score]] explains why task observations remain useful after a score has been calculated. [[retrieval-and-citations]] considers a separate layer: explaining information with sources.
