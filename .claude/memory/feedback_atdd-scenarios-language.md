---
name: atdd-scenarios-language
description: Show the ATDD Given/When/Then scenarios to the user in the language of the user, not in English.
type: feedback
---

When you show the ATDD specification for approval, write the scenarios in the language of the user (Portuguese for this user). The rule "content in English" covers the files of the repo, not the reply.

**Why:** on 2026-11-04 the user said that scenarios in English force a read in two languages, which makes no sense.
**How to apply:** write the Given/When/Then keywords and text in the reply language. The test names in the code stay in English (the reference `language/i18n.md` of the plugin `code`).
