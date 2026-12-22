---
name: craft
description: The central workflow to build something. The session is the master, which plans, gives the work to agents in parallel or to one session per front, and checks what comes back. The first word forces the way, multiagents or master. Only the user calls it, with /craft:craft.
argument-hint: "[multiagents|master] <what to build, an activity slug, or empty to continue the board>"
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

## Choose the way

This session is always the master: it plans, writes the briefs, checks and talks to the user. It never writes the code, not even in a small task. What changes is who receives the work.

The first word of the request forces the way. It is not a part of the request. Accept it in the language of the user too (`multiagentes`).

| First word | Way |
|---|---|
| `multiagents` | Agents, in this session. Never open another session, even when the work is large |
| `master` | Fronts, one session each, even with one subject |
| none | You choose, by the table below |

| The request | Way |
|---|---|
| One subject, up to about 8 items. A few edits are an activity of one item | Agents: an activity with `references/workflow/activity.md`, sections 1 to 6, and the format in `references/workflow/activity-format.md`. Give the items to the agents with `references/team/subagents.md` |
| Two or more subjects that a person would review apart (login, users, billing), or work for more than one session | Fronts: `references/team/fronts.md` |

With `multiagents`, cut the items so that two or more are ready at the same time, and start them in the same message. When the work has no two independent items, say why in one line, and use the agents in series.

Say the way in one line, and go on. The user can change it.

When the scope still has open decisions, `/craft:plan` closes them before the work. Suggest it once.

## The three levels

| Level | Model | Does | Never does |
|---|---|---|---|
| **Master** (this session) | the large model of the session | sees the whole, cuts the fronts or the items, writes the briefs, opens the sessions or starts the agents, checks each delivery, talks to the user | code, not even a small fix |
| **Front** (one session each, skill `craft:front`) | the large model of the session | owns one subject from the contract to the delivery, prepares the shared parts, starts the agents, decides the findings | work outside its paths, its own approval |
| **Agent** | the smallest that does the item well, chosen at each start | one item from a brief: tests, code, audit, E2E, mockup | a commit, the full suite, another front |

With agents and no front, the middle level does not exist: the master does its part, except the code.

The hooks hold these limits: the master cannot edit code, with fronts or with an activity, a front cannot edit outside its paths, only `craft:verifier` records a verdict, and a front ends its turn only when it is delivered, blocked, or waiting for the user.

## End

When all fronts are accepted, or every item is verified, give the user each result with its evidence, what was not verified, and the decisions that wait for them. Then offer `craft:retro` once, to turn what happened into improvements.
