---
name: retro
description: Looks back at the sessions on this computer, finds with evidence what worked, what failed and what was repeated, and turns it into improvements of the workflow. Use when the user asks for a retrospective, a review of the last sessions or how to improve the plugins. Not for a code or PR/MR review.
argument-hint: "[period, session or subject]"
---

# Retrospective

The result is a few changes with evidence, not a summary of what happened. A lesson without a change is not learned.

## 1. Collect

1. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/retro.ts --days <n> --exclude ${CLAUDE_SESSION_ID}`. It reads only the sessions of the current project and its worktrees. Use `--all` only when the user asks for the other projects, and `--session <id>` for one session.
2. Read the lessons that the fronts recorded (`.claude/local/fronts*/*.json`, field `lessons`), and the lessons of earlier retrospectives in `.claude/memory/`.
3. Read `references/signals.md`, and look for its signals. The numbers say where to look. Open the transcript only at those points, to find the cause.

## 2. Judge

For each signal, write: what happened, how many times, in which sessions, what it cost, and the cause. Then answer:

- Was there already a rule for it? A rule that was written and ignored does not need more words. It needs a hook, a script or a tool that does the right thing.
- Did an earlier change work? Compare the same number before and after it. If it did not move, remove or replace the change.
- What worked and must stay? Name it, so that no improvement removes it.

One case is an accident. Two are a pattern. With few cases, say how many.

## 3. Propose

At most 7 changes, the largest gain first, each with the evidence, the place, the size and the risk:

| Place | When |
|---|---|
| A hook or a script of the plugin that owns the subject | a machine can check it |
| The text of a skill or of an agent | it needs judgment, and no rule existed |
| `.claude/memory/` or `CLAUDE.md` of the project | it is true only in this project |
| Nothing | it happened once, or the fix costs more than the problem |

Show also what to delete. Then wait for the choice of the user.

## 4. Apply

Only what the user chose. In the repo of the plugin, use a branch, test first, and update its docs. If the source of the plugin is not on this computer, save the proposal in the project and say so.

Save each confirmed lesson as the memory rules say (`../master/references/writing/memory.md`), with the number that proves it, so the next retrospective can compare.

## Privacy

A transcript can hold passwords, tokens and personal data. The script removes the common forms, not all. Never copy a credential, a name or an excerpt of a session to a lesson, a plugin or a PR/MR. A lesson of a plugin does not name the project.
