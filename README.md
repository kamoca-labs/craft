<p align="center">
  <img src="./assets/icon.png" alt="Craft plugin blueprint icon" width="180">
</p>

# Plugin `craft`

The central workflow to build things: how the work is cut, who does each part, and who decides that it is ready.

## Contents

- [Installation](#installation)
- [Choose how to work](#choose-how-to-work)
- [The three levels](#the-three-levels)
- [Craft and code](#craft-and-code)
- [Commands](#commands)
- [Agents](#agents)
- [Hooks](#hooks)
- [Scripts](#scripts)
- [Use cases](USAGE.md)
- [Release notes](CHANGELOG.md)

## Installation

```bash
claude plugin marketplace add kamoca-labs/marketplace
claude plugin install craft@kamoca
claude plugin install code@kamoca
```

Up to 1.3.1, craft also had the rules of code. They are now in the plugin [`code`](https://github.com/kamoca-labs/code#readme): install both to keep them.

The plugin needs Node 22.18 or later. The commands appear in the next session. The update steps are in the [marketplace README](https://github.com/kamoca-labs/marketplace#installation).

## Choose how to work

You name the way, and the command does it:

| You type | What happens |
|---|---|
| `/craft:multiagents <task>` | This session orders the task in items that can run in parallel, starts many agents at the same time and checks each result. No other session opens. |
| `/craft:master <activity>` | This session becomes the master of the activity. It cuts the work in fronts, opens one session for each, and accepts or returns the deliveries. |
| the request, with no command | A normal session, for a quick fix. The plugin `code` still holds how the code is written. |

In both commands the session never writes the code. In `multiagents`, you can release it ("do this one yourself"): it records your words.

## The three levels

What `/craft:master` builds:

```
master session        sees the whole, cuts the fronts, checks the deliveries, writes no code
  front session       one subject (Login), from the contract to the delivery
    agents            one item each, in parallel: tests, code, audit, E2E
    craft:verifier    did not build it, and decides if each criterion is true
```

The state is on disk, in `.claude/local/fronts/`: the board, the brief of each front, the verdicts with their evidence. A session that stops at a limit loses nothing, and another one continues.

`/craft:multiagents` has no middle level: the session starts the agents. Its state is in `.claude/local/activities/`.

## Craft and code

| `craft` | `code` |
|---|---|
| Plan, fronts, activities, briefs, delivery | Principles, ATDD, tests, E2E, i18n |
| Verifier: is the criterion true? | Auditors: is the diff right? |
| Project memory, retrospective, architecture document, hook from a correction | Mandatory setup: lint, types, coverage |
| Hooks of role and evidence | Hooks of code, tests and push |

Craft knows the plugins `code`, `design`, `docker` and `git`. [The team map](skills/master/references/team/team.md) lists every skill and agent of the four, with the kind of work of each one. You ask for the result, and craft takes the names from the map. Without one of the plugins, it says what stays without it. A test compares the map with the plugins that are next to this repo, and fails when a skill or an agent appears, changes its name or goes away.

## Commands

| Command | Started by | What it does |
|---|---|---|
| `/craft:multiagents` | you | Orders a task in waves of items and starts many agents in parallel, in this session. |
| `/craft:master` | you | Makes this session the master of one activity, with one session per front. |
| `/craft:plan` | you | Turns a scope into an activity without gaps. It decides with a recommendation and a reason, a fresh Haiku agent (the Goldfish) looks for what is missing, and you review once at the end. |
| `/craft:front` | you or Claude | Runs one front of the board. It is the first message of the session of a front. |
| `/craft:retro` | you or Claude | Reads the sessions of this project on your computer, finds with evidence what worked and what was repeated, and proposes changes. It applies only what you choose. |
| `/craft:hook` | you or Claude | Turns a correction into a project hook. |
| `/craft:memory` | you or Claude | Saves or forgets a project fact in `.claude/memory/`. |
| `/craft:doc` | you | Writes `ARCHITECTURE.md` in the [arc42](https://arc42.org) structure, one section at a time. |

## Agents

| Agent | Model | Work |
|---|---|---|
| `craft:verifier` | the model of the session, named in the call | Tries to prove each criterion false on the running result. Edits nothing. |
| `craft:worker` | chosen for each item by who starts it | One item that no specialized agent covers. |
| `craft:reader` | Haiku | Reads a large file, a log or many files, and answers a question with the lines. It decides nothing. |
| `craft:goldfish` | Haiku | The gap search of `/craft:plan`, and only that. |

## Hooks

No hook injects text at the start of a session or on a prompt. Without a board or an activity, they allow everything, except `agent-model` and `large-read`, which hold in every session.

| Hook | When | What it holds |
|---|---|---|
| `front-roles` | before `Edit`/`Write` and `Bash` | The master does not edit code, with fronts or with an activity. A front edits code only in its paths. Only `craft:verifier` records a verdict. The agents of the workflow do not commit, push, deliver or accept. |
| `front-gate` | end of the turn | The session of an open front does not end in silence: it shows the criteria that are missing, once per turn. It releases a blocked front, a question to you, and a turn with agents at work. |
| `activity-gate` | end of the turn | The same for an activity: the next item without evidence. It releases a turn with agents at work. |
| `agent-model` | before an agent starts | The call names the model. Without it, the agent runs on the model of the session, the most expensive one. It covers the agents of `craft`, `code` and `design` and the general ones of Claude Code, except those with a fixed model. |
| `large-read` | before `Read` | The first whole read of a text file above 16 KB stops once, and offers `craft:reader` or a part of the file. The same call again passes. It never stops an agent, an instruction file or an image. |
| `memory-outside-project` | before `Edit`/`Write` and `Bash` | Project memory goes to `.claude/memory/`, not to `~/.claude/projects/`. |

The hooks prevent mistakes. They do not stop someone who wants to get around them.

## Scripts

| Script | Use |
|---|---|
| `scripts/front.ts` | The board, the fronts, the verdicts and the deliveries. |
| `scripts/activity.ts` | The activity of one session. |
| `scripts/retro.ts` | The numbers of the past sessions: active time, agents, full runs, denials, your messages. It removes the common forms of a secret. |
| `scripts/skill-budget.ts` | Characters that the skills cost in every session. |

Tests: `node --test 'hooks/tests/**/*.test.ts'`.
