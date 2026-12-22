---
name: plan
description: Turns a large scope into a linear activity. Claude finds the facts, takes each decision the request leaves open with its recommended option, answers the gaps of a fresh Haiku subagent (the Goldfish) the same way, and the user reviews the finished plan. Only the user calls it, with /craft:plan.
argument-hint: "<scope, with every decision you already have>"
disable-model-invocation: true
---

# Plan

The user states the scope and reviews the finished plan. Claude does everything between: it finds the facts, takes each open decision with its recommendation, and closes every gap. The plan ends when an executor can do each item without a guess, and the user approved it. This skill writes no code.

Session id: `${CLAUDE_SESSION_ID}`. Activity CLI: `node ${CLAUDE_PLUGIN_ROOT}/scripts/activity.ts <command> --session ${CLAUDE_SESSION_ID}`.

The pattern comes from the Elephant-Goldfish model of Google (`github.com/google/elephant-goldfish-model`). You are the Elephant: you hold the context and write. The Goldfish reviews in a fresh context, without this conversation.

## Rules

- **The words of the user bind.** Each decision in the request, or in a review answer, is final. Never change it, and never replace it with your recommendation.
- **Facts are your work.** Find them in the repo, the docs, a tool or the web. Never ask the user a fact that you can find. A fact without a source is an assumption: treat it as a decision.
- **Open decisions are your work until the review.** Scope, behavior, name, priority, trade-off that the request does not fix: compare the valid options and take the recommended one, with its reason. Do not ask the user before the review. The user decides each one in the review.
- **One stop only.** Between the scope and the review, do not stop to ask. The review is the only question of this skill.

## Steps

1. **Start.** Read `../master/references/workflow/engineer.md` and follow it. In this skill, its rule on decisions works through the review. Read the memory catalog `.claude/memory/MEMORY.md`. Read `../master/references/team/team.md`: it says which skill and which agent does each kind of item. For a scope with code, load `code:code`: it maps what already exists and says which layer proves each scenario.
2. **Scope.** Use the argument. Without one, ask the scope in one sentence, ask the user to put in it every decision that they already have, and stop. The spec is `.claude/local/plans/<slug>.md`. If it exists, continue from it. To create it, read `references/spec-format.md`. Record each decision of the request as decided by the user.
3. **Facts.** Read what the scope touches (code, `CLAUDE.md`, `docs/`, `.claude/memory/`, config). A fact closes a decision: do not deliberate what a fact answers.
4. **Deliberation.** List every decision that the scope needs. Take them in order of their prerequisites. For each open one, read `references/round.md`, section "Deliberation", and record the options, the recommended one and the reason in the spec. Do not send them to the user.
5. **Activity.** Read `../master/references/workflow/activity.md`, sections 1 and 2. Write the activity from the spec: each item has `do`, `accept` and `check`. Put the spec path in the goal, so the Goldfish reads it. Before you write, read `../master/references/writing/ste.md`.
6. **Goldfish.** Start the `craft:goldfish` subagent. Give it only the path of the activity file. Never give it a summary, the decisions or this conversation: a review with your context is not a Goldfish review.
7. **Gaps.** Close each `GAP` line yourself. A gap that a fact answers: find the fact and record it with its source. A gap that needs a decision: deliberate it as in step 4. Then update the spec, change the activity with `replan`, and run the Goldfish again.
8. **Limit.** Stop the loop when the Goldfish replies `NO GAPS`, or after 3 Goldfish rounds. After 3 rounds, deliberate each gap that is still open, and mark it `unresolved gap` for the review.
9. **Review.** Read `references/round.md`, section "Review", and send the review. Stop and wait.
10. **Answers.** Record the answers as `round.md` says. If no decision changed, set the spec `status: complete`, and the next step is `/craft:multiagents <slug>`. If a decision changed: reopen the decisions that depend on it, deliberate them again, change the activity with `replan`, run the Goldfish once, close its gaps as in step 7, and send a review with only what changed. After 2 such reviews, ask each decision that is still contested as an open question, with no recommendation.
