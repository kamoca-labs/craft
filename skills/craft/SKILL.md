---
name: craft
description: The central workflow to build something. A master session plans the whole and opens one session per front, each front orchestrates specialized agents in parallel, and an independent verifier decides what is ready. Only the user calls it, with /craft:craft, for a small task too.
argument-hint: "<what to build, an activity slug, or empty to continue the board>"
disable-model-invocation: true
---

# Craft

Session id: `${CLAUDE_SESSION_ID}`. Front CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/front.ts <command> --session ${CLAUDE_SESSION_ID}`. Activity CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/activity.ts <command> --session ${CLAUDE_SESSION_ID}`.

Craft owns how the work moves. The plugins `code`, `design`, `docker` and `git` own how each subject is done. `references/team/team.md` is the map of their skills and agents. When the work reaches a subject, take the name from the map and load it by yourself. The user does not have to name it. If a plugin is missing, say what stays without it, and go on.

## Start

Once per call:

1. Read `references/workflow/engineer.md` and follow it for the whole call.
2. Read the memory catalog `.claude/memory/MEMORY.md` and the files that touch the subject. To save a memory, follow `references/writing/memory.md`.
3. Read `references/team/team.md`, and find in it the row of the request.
4. Before you write a doc, a brief, a commit or a PR/MR, read `references/writing/ste.md`.
5. Run `board` of the front CLI. If it has open work, continue it.

## Choose the size

| The request | Way |
|---|---|
| A few edits that you can check at once | Do it here, with `code:code` for code. No board, no activity |
| One subject, up to about 8 items, one session is enough | An activity: `references/workflow/activity.md`, sections 1 to 6. The format is in `references/workflow/activity-format.md`. Items ready at the same time go to agents: `references/team/subagents.md` |
| Two or more subjects that a person would review apart (login, users, billing), or work for more than one session | Fronts: `references/team/fronts.md`. This session becomes the master |

Say the choice in one line, and go on. The user can change it.

When the scope still has open decisions, `/craft:plan` closes them before the work. Suggest it once.

## The three levels

| Level | Model | Does | Never does |
|---|---|---|---|
| **Master** (this session) | the large model of the session | sees the whole, cuts the fronts, writes the briefs, opens the sessions, checks each delivery, talks to the user | code, not even a small fix |
| **Front** (one session each, skill `craft:front`) | the large model of the session | owns one subject from the contract to the delivery, prepares the shared parts, starts the agents, decides the findings | work outside its paths, its own approval |
| **Agent** | the smallest that does the item well, chosen at each start | one item from a brief: tests, code, audit, E2E, mockup | a commit, the full suite, another front |

The hooks hold these limits: the master cannot edit code, a front cannot edit outside its paths, only `craft:verifier` records a verdict, and a front ends its turn only when it is delivered, blocked, or waiting for the user.

## End

When all fronts are accepted, give the user the result of each front with its evidence, what was not verified, and the decisions that wait for them. Then offer `craft:retro` once, to turn what happened into improvements.
