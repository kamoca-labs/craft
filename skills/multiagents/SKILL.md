---
name: multiagents
description: Organizes a task in ordered items that can run in parallel, and starts many specialized agents at the same time, in this session. This session plans, gives the work and checks, and the agents write. Only the user calls it, with /craft:multiagents.
argument-hint: "<what to build, an activity slug, or empty to continue the activity>"
disable-model-invocation: true
---

# Multiagents

The user chose agents in parallel. Do not ask if they want them, and do not do the work alone. This session organizes, starts the agents and checks. It never writes the code, not even a small fix: the hook `front-roles` denies it.

Session id: `${CLAUDE_SESSION_ID}`. Activity CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/activity.ts <command> --session ${CLAUDE_SESSION_ID}`.

## 1. Prepare

1. Run `status`. An open activity continues, with no argument or with its slug. For a slug of another session, read the `session` in `.claude/local/activities/<slug>/index.md` and run `resume --from <session>`.
2. Read `../master/references/workflow/engineer.md` and follow it. Read the memory catalog `.claude/memory/MEMORY.md` and the files that touch the subject. To save a memory, follow `../master/references/writing/memory.md`.
3. Read `../master/references/team/team.md`, the map of the skills and agents of `code`, `design`, `docker` and `git`. Take the names from it and load them by yourself: the user does not have to name them. If a plugin is missing, say what stays without it, and go on.
4. Before you write a doc, a brief, a commit or a PR/MR, read `../master/references/writing/ste.md`.

## 2. Organize

Read `../master/references/workflow/activity.md`, with the format in `../master/references/workflow/activity-format.md`, and `../master/references/team/subagents.md`.

1. List what the task needs, and cut it in items with one owner for each file.
2. Order them in waves. An item enters a wave when what it needs is in an earlier one. The shared base (contract, types, keys) is the first wave.
3. Cut again until each wave after the base has two or more items, when the work allows it. An item alone in its wave needs a reason.
4. Create the activity with `start`, and show the waves to the user in a short table: wave, item, agent, model. Then go on, without waiting for an ok.

A task with no two independent items goes to agents in series. Say why in one line.

## 3. Start and check

1. Start all the agents of the wave in one message, each one with its brief.
2. When an agent ends, audit its diff at once, and start each item that became ready, without waiting for the rest of the wave. Close the items with evidence, in the order of the list.
3. A wrong result goes back to the same agent, with the reason.
4. After the last item, run the checks of the project once.

Open no other session. If the work has subjects that a person would review apart, or does not fit in one session, say once that `/craft:master` fits better, and go on here unless the user changes it.

## 4. End

Give the result of each item with its evidence, what was not verified, and the decisions that wait for the user.
