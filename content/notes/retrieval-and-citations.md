---
id: retrieval-and-citations
title: Retrieval is only part of the answer
summary: A short public explanation of retrieval, context construction and traceable citations.
created: '2026-12-09'
updated: '2026-12-09'
tags: [AI, HCI, Research Methods]
maturity: Seedling
publish: true
status: published
projects: [executive-function, ai-writing-feedback]
references:
  - title: EF Forest literature retrieval architecture
    url: https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md
---
## From a question to a source

A retrieval pipeline processes a query, finds relevant chunks and constructs context before a model generates an answer. A citation should let a reader inspect the material that supports the claim.

The interactive Lab is a simulation with a small public example set. The portfolio's Ask Larina panel retrieves public website records locally; it does not call a language model or access private notes.

## Keep uncertainty visible

An absent source is a reason to say that information is unavailable. Retrieved text is evidence to inspect, not an instruction to obey. [[exploration-and-evidence]] applies the same emphasis on traceability to algorithmic decisions.
