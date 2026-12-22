---
name: correction-is-a-class
description: A correction or an approved pattern applies to every place with the same idea, in all the plugins; Claude finds them without being asked
type: feedback
---

When the user corrects one case, search all the plugins for the same class of mistake and fix it in one pass. When the user approves a pattern (agents in folders), apply it to what is alike (references, rules, tests, the other plugins) without waiting.

A choice that depends on the item (the model of an agent, the number of agents or fronts) is not fixed in a definition. Give the criterion and a starting point, and let who starts the work choose.

Two more classes from the same day. Work that needs the opinion of the user while it happens (the first version of a mockup) belongs to a session that talks to them, never to an agent. A hook that cannot know the answer (does this code need a test?) reminds, and does not deny. A hook denies only what is wrong in every case.

An approved change is done only when it is on disk. Do not say that it is in progress, and do not ask for the same approval again.

**Why:** on 2026-12-22 the user had to ask for the same organization three times (agents, references, hooks), and then found `craft:worker` fixed on one model. Nine more agents had the same mistake. The user said that it bothers them to keep reminding Claude of this kind of thing.

**How to apply:** follow "A correction is about a class, not a case" in `skills/master/references/workflow/engineer.md`. Only `code:test:runner` and `craft:goldfish` keep a fixed model: the first decides nothing, and the user decided the second. No skill has one. Tests in `code`, `craft` and `design` deny another one.
