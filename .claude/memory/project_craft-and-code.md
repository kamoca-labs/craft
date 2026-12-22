---
name: craft-and-code
description: On 2026-12-22 the user split craft in two plugins. craft is the workflow, code is how code is written. Evidence and limits of the decision.
type: project
---

`craft` keeps the work: master, fronts, agents, verifier, plan, memory, retrospective. `code` has the principles, ATDD, tests, setup, audit and the code hooks.

**Why:** the user wants a rigid workflow with a master session, one session per subject and many agents in parallel, and a code plugin whose setup is mandatory. A look at the sessions of one large project gave the numbers:

- Each build agent ran the full coverage 3.6 times. Written rules moved it to 4.3, and hooks with smaller items to 1.5 (only 11 agents in the last group).
- The code hooks depended on an active activity, so they were off in the longest work.
- The session that coordinated also approved. It declared the work complete with 7 items that did not match their mockups, and an outside evaluator found them.
- State on disk survived about 46 compactions and 15 stops at the usage limit.

Decision of the user (2026-12-22): no `/craft:craft`. The user names the way of work, and the command does it: `/craft:multiagents` orders the task in items and starts many agents, `/craft:master` makes the session the master of one activity. Do not bring back an entry that chooses for the user.

**How to apply:**
- A new rule goes to the plugin that owns the subject. When a machine can check it, write a hook or a script, not a sentence.
- One front at a time per environment. More agents on one machine compete for it.
- In the next retrospective, compare the full runs per agent and the deliveries that the user had to return.
