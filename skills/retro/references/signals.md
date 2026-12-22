# Signals in the sessions

| Signal | Where to see it | What it often means |
|---|---|---|
| Full runs per agent above 1 | `full runs` of the agents | no runner with a saved result, or an agent that does not know its limit |
| The same hook denies many times | `denials` | the hook conflicts with another instruction, or its message does not say what to do |
| The user repeats a correction | `user` messages: "again", "I already said", "no" | the correction became no rule, or the rule is in a place that nobody reads |
| "Done" and then a problem found by the user | a reply that closes, then a correction | the one who built also approved, or the criterion could not be proved false |
| Many compactions | `compactions` | one session holds too much: cut fronts, and keep the state on disk |
| Long active time with few results | `active` against what was delivered | items in series that could run in parallel, or agents that wait for the same resource |
| Agents that search the same things | the first calls of the agents of one batch | the brief lacks the facts |
| Two agents on one file | edit errors, lost changes | the owner of the file was not named |
| The user waits for a question that the repo answers | questions in the replies | a fact asked as a decision |
| Long stretches with no message of the user and good results | few messages, many deliveries | what worked: keep it |

Read the numbers with care:

- A copied session repeats the lines of the original. The script counts a copied agent once, and not a copied session.
- A pause longer than 15 minutes is not active time.
- A run that prints the text of a command counts as a run. Open one case before you conclude.
- Few agents in a period give a weak average. Give the number.
