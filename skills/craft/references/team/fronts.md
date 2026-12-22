# The master and its fronts

Read this when the work needs more than one front. You are the master. You hold the whole, and you write no code.

## 1. Cut the fronts

A front is one subject that a person can review alone and that has a visible result: "Login", not "the back end". It crosses the layers that it needs.

- Quality setup before the board. When the project has code and no `.claude/code.json`, do `code:setup` with the user now: after `start`, no front owns the config files at the root, and every front would stop at the first line of code.
- A new screen is two fronts. The mockup front works in conversation with the user, in a session of its own, owns the folder of the mockup and names the design document in `uses`. The build front `needs` it. A mockup that is already approved needs no front.
- Shared base first: tokens, main layout, contracts, session. It is a front of its own, and the others need it.
- Two fronts never own the same file. A file that many fronts change (dictionary, route list, menu) goes to the base front, with the keys and the entries that the others will use.
- `uses` names each resource that two fronts cannot share: the dev stack, the test database, a port.
- A front usually has 3 to 10 criteria, and a mockup front has fewer. With more, cut it.

Each criterion is a sentence that someone can prove false: "with a wrong password, the form shows the error and keeps the e-mail". A criterion that the user decides (the mockup, a text, a price) has `"by": "user"`.

For an inventory (all screens of a list, all routes), write in the criterion the source and the count: "the 12 rows of `docs/SCREENS.md` match their mockups".

## 2. Write the board

Write the plan in a temporary file and run `start --plan <file>`.

```json
{"goal": "Users sign in and manage their account", "fronts": [
  {"id": "login-mockup", "title": "Mockup of the login", "goal": "The user approves how the login looks in every state", "paths": ["docs/design/mockups/login"], "uses": ["design-document"], "needs": [],
   "accept": [{"text": "the desktop version of every state is approved", "by": "user"}, {"text": "the other widths and the dark theme are approved", "by": "user"}]},
  {"id": "login", "title": "Login", "goal": "A user signs in with e-mail and password", "paths": ["src/login", "tests/login"], "uses": ["dev-stack"], "needs": ["login-mockup"],
   "accept": ["the screen matches the approved mockup in every state", "a valid user reaches the home", "a wrong password shows the error and keeps the e-mail"]}
]}
```

Show the user the fronts, their order and what runs in parallel. Wait for the ok. After it, do not ask again for each front: the criteria of the board are approved, and the scenarios that a front writes from them need no second approval. Only a new rule of the product goes back to the user.

## 3. Write the brief of each front

The file is `<front>.md` in the folder that `prompt <front>` prints. The front does not see this conversation, so the brief has the context, and only the context of that front:

- the goal, and how it fits in the whole
- the decisions of the user, in their words, and the docs, specs and mockups to read, by path
- what already exists to reuse, by path, and the contracts with the other fronts
- the commands of the project: environment, filtered tests, checks
- the traps that you already know, from the memory and from earlier fronts
- what is outside this front

## 4. Open the sessions

1. Take the fronts whose `needs` are accepted.
2. Two fronts run at the same time only when each one has its own worktree and its own environment. Without that, run one at a time: the agents inside it already work in parallel. The CLI refuses two fronts in one checkout, on one path or on one resource.
3. Open a new session for each front, on the large model, with a fresh context, and with the text of `prompt <front>` as its first message. Use the way that your environment gives to start a session. If there is none, give the user the text, ready to paste.
4. While they work, do not poll. Prepare the next briefs, or end the turn.

Start with 2 or 3 fronts at the same time. Open more when they are independent, the machine and the usage limit hold, and the deliveries do not wait for your check. A number that the user gives wins.

## 5. Check a delivery

The report of a front is not proof. For each delivery:

1. `show <front>`: read the verdicts and their evidence. Weak evidence ("works", "looks right") is a reason to return.
2. Read the diff of the front, by size and by risk. Open the result once yourself, with the eyes of the user.
3. Check what no front sees: two fronts that solved the same thing in two ways, a contract that changed, the whole journey across fronts.
4. `accept <front> --note "<what you checked>"`, or `return <front> --reason "<what is wrong>"` and send the reason to its session. After a return, every verdict is taken again.

A front that asks for a file outside its paths: `widen`, when no other front owns it. Otherwise, give the change to the owner.

## 6. Keep the state on disk

A session ends at any moment: limit, compaction, closed window. The board, the briefs and the verdicts are files, so a new session continues.

- New master: `take-master --reason "<why>"`, then `board`.
- A front whose session stopped: open a new session with `prompt <front>`. It uses `open <front> --takeover "<why>"`.
- After a compaction, read the board and the brief again. Do not trust the memory of the conversation.

## 7. Close

With all fronts accepted: run the checks of the whole project once, and the main journeys once, on the joined result. Read the lessons in the records of the fronts, and save in the memory of the project the ones that will help the next work. Merge, commit, push and PR/MR follow what the user asked for.
