# The team: who does each kind of work

## Contents

- From the request to the team
- Code, Design, Docker, Git: the skills and the agents of each plugin
- Craft

Read this when you cut the work, write a brief or start an agent. Craft decides who and when. The plugin of the subject knows how.

A **skill** loads its rules in this session. An **agent** works apart, from a brief, and loads its own references. It cannot talk to the user, so work that needs their opinion while it happens stays in a session. For an agent, name the agent, and do not paste its rules. If a name below is not in the list of your session, the plugin is not installed: say what stays without it.

## From the request to the team

| The request | Load here | Agents, in order |
|---|---|---|
| A feature with a screen | first the mockup, as in the row below, then `code:code` | testers, coders, auditors, E2E, runner, verifier |
| A feature with no screen | `code:code` | back-end testers, coder, auditor, runner, verifier |
| A bug | `code:code` | the tester of the lowest layer that shows it, then the coder of that side |
| Only the look of a screen | `design:style` | none: work on the rendered screen, then `design:review` |
| Only a mockup | `design:mockup`, in a session that talks to the user | none for the desktop version. After its approval, the designer for the other widths and themes |
| A refactor | `code:code` | the coder of the side, the auditor, the runner |
| Tests that are missing | `code:code` | the testers of the layer |
| Is everything green? | none | the runner |
| A project with no lint, types or coverage | `code:setup` | none |
| The health of a repo | `code:audit` | none |
| The environment (compose, image, port, volume) | `docker:docker` | none: one environment has one owner |
| Commit, PR/MR, pipeline, release | the section Git below | none |

## Code: the plugin `code`

```
backend/    coder, auditor
frontend/   coder, auditor
test/       backend (unit, feature), frontend (unit, feature), e2e, runner
```

| Agent | Give it this | It does not do |
|---|---|---|
| `code:test:backend:unit` | a business rule and its edges | database, HTTP |
| `code:test:backend:feature` | a route, a job or a command, with the real test database | each edge of a rule |
| `code:test:frontend:unit` | a function, a hook or a component | a whole screen |
| `code:test:frontend:feature` | a screen with its data and states, the network answered at the boundary | the real system |
| `code:backend:coder` | the red tests of the back end | tests |
| `code:frontend:coder` | the red tests of the front end and the approved mockup | tests, a new visual pattern |
| `code:backend:auditor` | the diff of the back end | fixes |
| `code:frontend:auditor` | the diff of the front end | fixes |
| `code:test:e2e` | one new journey of the user, with the feature ready | variations, edge cases |
| `code:test:runner` | the names of the checks, once, at the end | fixes, a run that is still valid |

The setup of the project is `code:setup`. Its state is in `.claude/code.json`, with the names of the checks.

## Design: the plugin `design`

| Name | Use |
|---|---|
| `design:mockup` (skill) | a new screen: the session draws the desktop version with the user, then calls a designer |
| `design:states` (skill) | the state contract, before the drawing |
| `design:figcraft-designer` (agent) | the default: the other widths and themes of a screen that the user approved |
| `design:figma-designer` (agent) | the same, only when the project gives a Figma file. It also reads a design |
| `design:design` (skill) | the entry for any other work on an interface |
| `design:style` (skill) | a change of look, with no change of behavior |
| `design:review` (skill) | the rendered screen against the mockup |
| `design:system`, `design:setup` (skills) | tokens, components and `DESIGN.md` |
| `design:connect` (skill) | the design tool does not answer |

## Docker: the plugin `docker`

The coordinator does this work itself, in series: a change in the environment stops every agent that uses it. Do it before the parallel part.

| Skill | Use |
|---|---|
| `docker:docker` | the entry: a question, or when you do not know which one below |
| `docker:create` | the project has no Docker |
| `docker:tune` | Docker exists, and it is broken, slow or out of the standard |
| `docker:ci` | build, deploy and rollback of the images |

Its hooks hold the names of the services, the volumes and the single `.env`. Follow their message.

## Git: the plugin `git`

Only the session that coordinates uses these, never an agent, and only when the user asked for the result.

| Skill | Use | Take care |
|---|---|---|
| `git:commit` | commits by subject, on a branch | it also pushes. When the user wants only local commits, do not load it |
| `git:mr` | opens or updates the PR/MR | public |
| `git:split` | cuts a large branch into small ones, one per subject | |
| `git:sync` | goes back to the updated main branch after the merge | |
| `git:undo` | undoes a commit, a rebase or a reset, with a backup | |
| `git:review` | reviews the PR/MR of another person | it publishes comments after the ok of the user |
| `git:ci` | finds the cause of a red pipeline | |
| `git:ci-cd` | creates or fixes the pipeline | the deploy of Docker images is `docker:ci` |
| `git:daily` | the notes of the standup | |
| `git:main`, `git:release` | a push to main, a new version | only the user starts them. Suggest the command |
| `git:publish` | commit, PR/MR, merge and tag in one command | only the user starts it. Suggest it when the whole work is accepted |
| `git:comment` | publishes the findings of a review as comments on the PR/MR | only the user starts it. Suggest it after a review of a PR/MR |

Each front with its own worktree has its own branch. The master decides the order of the merges, after it accepts the fronts.

## Craft

| Name | Use |
|---|---|
| `craft:worker` (agent) | a document, a config, a script or data that no agent above covers |
| `craft:verifier` (agent) | the verdict of a front, with only its id |
| `craft:retro` (skill) | what the last sessions teach |
| `craft:hook`, `craft:memory` (skills) | a correction that repeats, a fact of the project to keep |
