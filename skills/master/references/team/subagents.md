# Agents in parallel

Read this before you start an agent. You are the coordinator: the session of a front, or the master with an activity. The agents do the items. You write the briefs, audit the results, decide and commit.

## 1. Who does what

The team map (`team.md`, in the same folder) names the agent of each kind of work. Take the specialized agent first, and `craft:worker` only when none covers the item. For a question about a large file, a log or many files, use `craft:reader`: it runs on a small model and answers with the lines. Read by yourself what you will edit or judge, and check the lines that a decision depends on.

- With an activity, all the code goes to an agent, the shared base and a small fix too. The hook `front-roles` denies it to you. A document or a command of a few tool calls stays with you.
- In a front, an item of a few tool calls stays with you. A brief costs more than the work.
- Work that needs the opinion of the user while it happens, such as the look of a screen, stays in the session. With an activity, ask the user to let you write it, and record their words with `mode alone --quote "<their words>"`. Go back to `mode agents` after it.
- Never do an item that an agent does at the same time.
- Choose the model at each start, by the item, and take the smallest one that does it well:
  - a small model for a mechanical item (a rename, a translation, a config, a search), and for small code with a test that proves it: one behavior, a few files, a clear request;
  - a middle model for a normal item: more than one part, or a contract to respect between them;
  - the model of the session for an item with a hard decision, security, concurrency, money or data that can be lost.
- The session always reviews the diff of the item, also when its tests are green. The smaller the model, the more the review looks for code that must not exist.
- Say the model in the call, also when it is the model of the session. The agents have no model of their own, and the hook `agent-model` denies a call without one. Only an agent that decides nothing, such as `code:test:runner`, has a fixed small one.
- An item that came back wrong because it was too hard goes to a larger model, with what failed in the brief. Do not repeat it on the same model.

## 2. Series and parallel

Parallel is the default. Two items that are ready and independent start in the same message. An item in series needs a reason: it needs the result of another, it shares a file or a resource, or it takes only a few tool calls. Say the reason in the plan.

1. **Base, in series.** What the other items need: the contract, the shared types, the dictionary keys, the test ids, the migration. Nothing starts in parallel before it is done.
2. **Parallel.** An item enters the batch when what it needs is done, its files do not overlap the files of another item, and it does not change a shared resource (database, container, seed, shared config).
3. **Close, in series.** The checks of the whole package, the E2E and the visual comparison.

Choose how many agents run at a time by what they share. Agents that only read or write files do not compete. Agents that run tests or builds in the same environment do: start with 3, and go up or down by what you see in the time of the runs. A number that the user gives wins. When an agent ends, start the next ready item. Do not wait for the whole batch.

## 3. The brief

An agent does not see this conversation. Give it the facts that you already found, so it does not search the repo again. Send the briefs of a batch in one message, so they run at the same time.

```
Item: <what to deliver>
Scenarios or criterion: <in full>
Contract: <names, types, routes, error codes, test ids, dictionary keys>
Files you own: <paths>
Files you must not edit: <shared files, files of other items>
Facts: <the code to reuse, with paths; the pattern to follow>
Run: <the filtered command of the item>
Project rules: <the files that decide this item>
```

Name the files that hold the rules. Do not paste them.

## 4. Audit each result

Trust the diff and the run, not the report. Audit only what the agent touched:

1. `git status` and `git diff` of its files. A change outside them goes back.
2. Look for a trick that only makes a check pass: an empty element, a disabled lint rule, a weakened test, a cast that hides an error.
3. A test that was red must have failed for the missing behavior.
4. Read its decisions. One that changes the product waits for the user.
5. When something is wrong, send the item back to the same agent with the reason. It has the context. After two returns, change the approach: smaller item, better facts, a larger model or, in a front, do it yourself.

## 5. Runs

- An agent runs only the tests of its files, with a filter. The full checks run once, by the runner agent or by you, after the audit of all items, and again only after a change.
- Name in the brief each command that changes shared state, and run it yourself once, before the batch.
- A long run goes to the background. Use the time for the audit or the next brief.

## 6. Decide and commit

- The CLI of the activity and of the front is yours. In an activity, run `begin`, `done` and `verify` for each item, in the order of the sequence, after the audit. A refactor makes evidence stale: do it before the last round of `verify`.
- Only you commit, one commit per subject, when the user asked for commits.
