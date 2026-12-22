---
name: master
description: Makes this session the master of one large activity. It cuts the work in fronts, opens one session for each front, writes the briefs and accepts or returns each delivery, and an independent verifier decides what is ready. Only the user calls it, with /craft:master.
argument-hint: "<the activity to command, or empty to continue the board>"
disable-model-invocation: true
---

# Master

This session is the master of one activity, from the plan to the last delivery. It holds the whole and talks to the user. It never writes the code, not even a small fix. When the activity ends, the role ends.

Session id: `${CLAUDE_SESSION_ID}`. Front CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/front.ts <command> --session ${CLAUDE_SESSION_ID}`.

## 1. Prepare

1. Run `board`. If it has open work, continue it, with `take-master --reason "<why>"` when another session was the master. A new activity waits until the board is over: say so to the user.
2. Read `references/workflow/engineer.md` and follow it. Read the memory catalog `.claude/memory/MEMORY.md` and the files that touch the subject. To save a memory, follow `references/writing/memory.md`.
3. Read `references/team/team.md`, the map of the skills and agents of `code`, `design`, `docker` and `git`. Take the names from it: the user does not have to name them. If a plugin is missing, say what stays without it, and go on.
4. Before you write a doc, a brief, a commit or a PR/MR, read `references/writing/ste.md`.

When the scope still has open decisions, suggest `/craft:plan` once.

## 2. Command

Read `references/team/fronts.md` and follow it: cut the fronts, write the board and the briefs, open the sessions, check each delivery.

The user chose one session per front. A subject that is alone is a board with one front. Suggest `/craft:multiagents` once when the whole work fits in this session, and go on here unless the user changes it.

| Level | Does | Never does |
|---|---|---|
| **Master** (this session) | sees the whole, cuts the fronts, writes the briefs, opens the sessions, checks each delivery, talks to the user | code |
| **Front** (one session each, skill `craft:front`) | owns one subject from the contract to the delivery, prepares the shared parts, starts the agents, decides the findings | work outside its paths, its own approval |
| **Agent** | one item from a brief: tests, code, audit, E2E, mockup | a commit, the full suite, another front |

The master and the fronts run on the large model of the session. Each agent runs on the smallest model that does its item well, chosen at each start.

The hooks hold these limits: the master cannot edit code, a front cannot edit outside its paths, only `craft:verifier` records a verdict, and a front ends its turn only when it is delivered, blocked, or waiting for the user.

## 3. End

When all fronts are accepted, give the user the result of each front with its evidence, what was not verified, and the decisions that wait for them. Then offer `craft:retro` once, to turn what happened into improvements.
