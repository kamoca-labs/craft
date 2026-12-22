# Using the `craft` plugin

## Contents

- [Many agents in this session](#many-agents-in-this-session)
- [A master session for a large activity](#a-master-session-for-a-large-activity)
- [Continue after a stop](#continue-after-a-stop)
- [Plan first, then the agents](#plan-first-then-the-agents)
- [Learn from the past sessions](#learn-from-the-past-sessions)
- [A correction becomes a hook](#a-correction-becomes-a-hook)
- [Project memory](#project-memory)
- [Architecture documentation with arc42](#architecture-documentation-with-arc42)
- [When a hook is wrong](#when-a-hook-is-wrong)

## Many agents in this session

```
/craft:multiagents export the orders to CSV: endpoint, button and tests
```

The session orders the task in waves. The items of one wave do not depend on each other, so their agents start in one message:

```
wave 1   contract of the export                       one agent
wave 2   tests of the endpoint, tests of the button   two agents together
wave 3   endpoint, button                             two agents together
wave 4   audit of each side                           two agents together
```

It audits each result, closes each item with evidence and starts the next one as soon as it is ready. It opens no other session and does not write the code. If you prefer that it does ("do this one yourself"), it records your words and goes on alone.

## A master session for a large activity

```
/craft:master the account area: login, profile and password recovery
```

1. The session becomes the master of this activity. It cuts the work into fronts and shows them with their order. You approve once.
2. It writes the brief of each front and opens its session. If your environment cannot open sessions, you get the text to paste.
3. In the front "Login", you approve the mockup. Then the front fixes the contract and starts the testers of the back end and of the front end together, then the coders, then the auditors, then the E2E tester.
4. `craft:verifier` starts with only the id of the front. It uses the login, compares the screen with the mockup and records one verdict per criterion. A change after the verdict makes it stale.
5. The front delivers. The master reads the evidence and the diff, opens the result, and accepts or returns with the reason.

```
$ node scripts/front.ts board
The account area
base                 accepted   3/3 criteria
login                delivered  4/4 criteria | needs base
profile              open       1/5 criteria | needs base
recovery             planned    0/4 criteria | needs login
```

Two fronts work at the same time only with their own worktree and their own environment. In one environment, one front runs at a time, with its agents in parallel.

## Continue after a stop

The state is on disk. Open a new session and call `/craft:master` with no argument: it finds the board and continues. For a front, the new session takes it over with the reason. For an activity of agents, call `/craft:multiagents <slug>`.

## Plan first, then the agents

```
/craft:plan paginate the orders screen: endpoint, screen and tests
/craft:multiagents orders-pagination-3f2a
```

The plan is a linear list in `.claude/local/activities/<slug>/index.md`, which you can open at any time. One item is `Next`. It closes only with evidence: a command that passes, a capture that Claude looked at, or your words.

- **You reject, Claude reworks.** Say that a screen "does not look good". The item and every item that depends on it come back.
- **New work** enters with `replan` and a reason. Valid evidence stays.
- **An item without access** is blocked with a reason, and the others go on. When everything left is blocked, the activity ends as incomplete, with the state saved. New work on it makes it active again.
- **`/goal`** is typed only by you. Ask for the line of the activity, and paste it.

## Learn from the past sessions

```
/craft:retro the last two weeks
```

Claude reads the sessions of this project on your computer, and shows for example that the agents ran the full suite three times each, although a rule said once. It proposes a script in place of the rule, with the numbers, and waits for your choice. After the change, the next retrospective compares the same number.

It reads other projects only when you ask. Lessons never hold credentials, names or excerpts of a session.

## A correction becomes a hook

You correct Claude ("do not run `git add .env`"). Claude checks if the correction repeats, if the input of the tool can show it, and if the pattern is rarely wrong. With three yes answers, it proposes the hook and waits for your approval. To ask directly:

```
/craft:hook never commit .env
```

## Project memory

```
/craft:memory integration tests need the local Redis
/craft:memory forget the deploy freeze rule
```

The memory is in `.claude/memory/`, one file per fact, with the catalog `MEMORY.md`. It goes to git, so the team sees it.

## Architecture documentation with arc42

```
/craft:doc
/craft:doc 5
/craft:doc packages/billing
```

Claude collects the facts from the repo and asks only what the repo cannot show, one round per section. A section stays open with `<!-- arc42:todo -->` until it is complete. Call it again to continue.

## When a hook is wrong

| It denied | What Claude does |
|---|---|
| A code edit in the master session | Gives the change to the front that owns the file. If the work is over, accepts the fronts: the board with all fronts accepted holds nothing. |
| A code edit in the session of an activity | Gives the change to an agent, or records your words when you ask it to write alone. |
| A file outside the paths of the front | Asks the master to widen the paths, or gives the change to the owner. |
| A delivery, because a file outside the front changed | Reverts it, or asks the master to widen. |
| The same thing again, with no reason | A false positive. Reproduces it in a test of `hooks/tests/`, and then fixes the rule. |
