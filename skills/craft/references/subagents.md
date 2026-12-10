# Subagents: parallel items, cheaper models, one auditor

Read this when two or more items of the activity are ready at the same time. You are the coordinator. Subagents on a cheaper model do the items. You write each brief, audit each result, verify the items and make the commits. Use subagents to save time and tokens of this session, never to do the same work twice.

## 1. Who does what

| Role | Model | Work |
|---|---|---|
| Coordinator (this session) | the session model | Splits the batch, writes the briefs, audits, runs the activity CLI, refactors, commits, reports. |
| `craft:worker` | Sonnet | Does one item: tests first, code, the filtered tests of the item. |
| Lookup (`Explore`, with `model: "haiku"`) | Haiku | Read-only search over many files, when you need only the conclusion. |

- The coordinator never does an item that a worker does at the same time. Wait for the result.
- An item of a few tool calls stays with the coordinator. A brief costs more than the work.
- Never give a worker a model more costly than Sonnet unless the user asks.

## 2. What runs in series, what runs in parallel

1. **Base, in series, by the coordinator or one worker.** The items that all other items need: the backend core, the main state of the screen, the shared contract. Nothing starts in parallel before the base is verified.
2. **Variations, in parallel.** An item enters the batch only when all of these are true:
   - every item in its `needs` is verified;
   - its files do not overlap the files of another item in the batch (compare `watch` and the files that `do` names);
   - it does not change a shared resource that another item of the batch uses (the dev database, a container, a migration, a seed, a shared config file).
   An item that fails one condition waits for the next batch. Two items on the same file never run at the same time.
3. **Close, in series, by the coordinator.** Refactor, quality checks (lint, types, coverage), E2E and visual comparison. They touch the whole scope, so they never run in parallel.

Batch size: at most 4 workers at a time. More workers use the usage limit fast. If the session stops at the limit, the activity resumes from the saved state.

## 3. The brief

The worker does not see this conversation. The brief is its only context. Give it the facts you already found, so it does not search the repo again. Send all briefs of a batch in one message, so they run at the same time.

```
Item: <id> <title>
Activity: .claude/local/activities/<slug>/index.md (read only this item)
Do: <do>
Accept: <accept, with the scenarios>
Check: <the command of the item, or what the review must show>
Files you own: <paths you may create or edit>
Files you must not edit: <shared files, files of other items in the batch>
Facts: <the existing code to reuse, with paths; the patterns to follow; the test filter>
Project rules: <CLAUDE.md, ARCHITECTURE.md, the docs that decide this item>
Decisions file: .claude/local/activities/<slug>/decisions/<id>.md
```

Do not paste the project rules or the clean code principles. Name the files that hold them. The worker reads them.

## 4. Audit each result

Trust the evidence, not the report. Audit only what the worker touched:

1. `git status` and `git diff` of the files it owns. A change outside them: revert it, or move it to the item that owns the file.
2. Look for a trick that only makes a check pass: an empty element, a disabled lint rule, a skipped or weakened test, a cast that hides a type error. Revert it and fix the cause, or send the item back to the worker with the reason.
3. Read its decisions file. A decision that the spec or `ARCHITECTURE.md` does not support stays a decision for the user (see 5). Do not apply it on your own.
4. Do not read the repo again and do not do the item again. If the diff and the check do not convince you, send the item back with what is wrong.

## 5. Verify, decide, commit

- **The activity CLI is yours.** Workers never run it. The CLI accepts only the `Next` item. After the audit of a batch, run `begin`, `done` and `verify` (or `approve`) for each item, in the order of the sequence.
- **The refactor makes evidence stale.** A refactor changes files under `watch`, so the gate asks for `verify` again. Plan the refactor before the last round of `verify`. Running `verify` again is not doing the item again.
- **Decisions.** Each worker writes its own file, so parallel writes never conflict. Never write decisions to `index.md`: the CLI rewrites it. At the end, merge the decision files into one list and show it to the user, without applying them.
- **Commits.** Only the coordinator commits, one commit per subject, after the audit.

## 6. Shared environment

All workers use the same containers and the same dev database.

- Name in the brief each command that changes shared state (migration, seed, reset, a setup that drops data). Tell the worker not to run it. The coordinator runs it once, before the batch.
- Each worker runs only the tests of its item, with a filter. The full suite and the E2E run in the close.
- A test or a setup that deletes data of another worker is a defect of the project. Record it as a decision for the user, and run the affected items in series until the user decides.
