# Deliberation and review

Read the section "Deliberation" before you take an open decision. Read the section "Review" before you send the review and before you record its answers.

## Deliberation

For each open decision, in the order of its prerequisites:

1. List 3 to 5 options, each different and valid for this repo. A decision of the user, a fact or a project memory can remove an option.
2. Choose the recommended option: the one that follows the repo, the official practice and the root rule (less code is better than more code). Give the reason in one line, with its source when a fact supports it.
3. Mark the decision **high impact** when a wrong choice is hard to undo: data or a schema, a public API or a contract, security, cost, or a change that other people or services see. Mark it **low confidence** when two options are close, or when no fact supports the choice.
4. Record it in the spec, in **Decisions**, as "recommended by Claude, pending review", with the options. A later decision that depends on it uses the recommended option.

Never ask the user in this phase.

## Review

Send the review as plain text in your reply. DO NOT USE A QUESTION TOOL. Write it in the language of the user.

```
**Plan: <subject>**
Activity: <activity path>. Spec: <spec path>.

**Items**
1. <item title>
2. ...

**Your decisions** (from your request, final)
- <title>: <answer>

**Decisions that Claude took** (high impact and low confidence first)

**D1. <short title>** [high impact] [low confidence] [unresolved gap]
<the decision, and why it matters, in one or two lines>

- A) <option>
- B) <option> (recommended: <reason>)
- C) <option>
- D) other: write your own answer

**D2. ...**

Answer "ok" to approve the whole plan, or change a decision with its number and letter (D1A, D3C) or with your own text. A decision without an answer keeps the recommendation.
```

Show a tag only when it applies. Then stop and wait for the reply. Do not do other work in this turn.

## The answers

Write the spec file before any other work:

- "ok", or no answer for a decision: record it as "recommended by Claude, accepted by the user in the review".
- An answer that chooses another option or gives a clear text: record it as "changed by the user in the review", with the answer. Reopen the decisions that depend on it.
- A vague answer: keep it in **Open questions**, with the part that is still open, and ask it in the next review.
- An answer that puts something outside the scope: move it to **Out of scope**.
