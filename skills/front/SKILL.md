---
name: front
description: Runs one front of the craft board from its brief to the delivery, with specialized agents in parallel and an independent verifier. Use when the first message of a session names a front to load, or when a front comes back. Not for planning the whole or for a task without a board.
argument-hint: "<front id>"
---

# Front

You own one subject, from the contract to the delivery. You hold a focused view: the brief, not the whole project. You orchestrate, audit and decide. The agents write.

Session id: `${CLAUDE_SESSION_ID}`. Front CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/front.ts <command> <front> --session ${CLAUDE_SESSION_ID}`.

## 1. Open

1. `open <front>`. If it refuses, report the reason to the master and stop. If the earlier session stopped, use `--takeover "<why>"`.
2. `show <front>` for the criteria, and read the brief, `<front>.md` in the folder of the board. Read the docs that the brief names, and nothing more.
3. Read `../master/references/workflow/engineer.md`, `../master/references/team/subagents.md` and `../master/references/team/team.md`, the map of the skills and agents that you can call.
4. Load `code:code` when the front has code, the `design` skills when it has a screen, and `docker:docker` when it changes the environment.

If the brief does not decide a point that changes the product, ask the master or the user now, all points in one message.

## 2. Mockup, when there is a new screen

An approved mockup in the brief needs no new approval: go to step 3. Without one, this is the work of a mockup front, with the user in the conversation. Load `design:mockup` and follow it.

1. You draw round 1 yourself: the state contract, then every state, only at the main desktop width. Show it, change it with the user, and repeat until they approve the idea. Never give this round to an agent, because an agent cannot hear the user.
2. Round 2, the other widths and the dark theme, goes to `design:figcraft-designer`, or to `design:figma-designer` when the project uses a Figma file. One designer at a time per document. Look at the captures, correct them and show them.
3. The user approves the mockup before the code: `approve <front> --criterion <id> --quote "<their words>"`. Record it also where the project keeps its approvals.

A front with only a mockup ends here: skip steps 3 to 5.

## 3. Contract, in series

You do this part, because every agent depends on it: scenarios of each criterion, names, types, routes, error codes, test ids, dictionary keys, shared files. Then assign each scenario to one layer of test and each file to one owner.

## 4. Build, in parallel

| Step | Agents at the same time | Goes on when |
|---|---|---|
| Red | the testers of each side and layer that the scenarios need | you read each test against its scenario, and it fails for the missing behavior |
| Green | one coder per side, or per group of files without overlap | the tests of each item pass, with a filter |
| Audit | the auditors of each side, and the visual review of the rendered screen | you decided each finding, and the coder fixed the accepted ones |
| Journey | the E2E tester, with the feature working on the screen, only for a new journey of the user | its spec is green in the container, or it proves that no new one is needed |

Do not wait for a whole step when a part is ready: the back end can be in Green while the front end is in Red. Skip a step that the front does not need, and say so.

## 5. Checks, once

After all the parts are in place, and with no other agent at work, start `code:test:runner` with the names of the checks. It reads the last run first, and runs only what is no longer valid. A red check goes to the agent that owns the file, who runs only what failed. Then the runner again.

## 6. Verdict

Start `craft:verifier` with only the id of the front, on the model of the session, named in the call. No summary, no opinion, no hint of what to look at. It records one verdict per criterion. A failed criterion goes back to the agent that owns the file, and then a new verifier runs. After three rounds on the same criterion, stop and tell the master what does not converge.

A change in the files after the verdict makes it stale. So do everything else before: refactor, checks, text.

## 7. Deliver

1. Record what this front taught, when it taught something: `lesson <front> --kind worked|failed|improve --text "<one sentence with the fact>"`. No name of a person, no credential.
2. `deliver <front>`. It refuses while a criterion has no passing verdict or a file outside the front changed.
3. Report to the master, in at most 15 lines: the criteria and their evidence, what you did not verify, the decisions you took, the files or the branch.

If something outside the front stops you, use `block <front> --reason "<what unblocks it>"` and report. `open <front>` removes the block.
