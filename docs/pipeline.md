# The pipeline

Each stage is a [Claude Code skill](https://code.claude.com/docs/en/skills)
in `.claude/skills/`. The stages hand off through files in
`test-cases/<STORY-KEY>/`, so you can inspect any stage, edit its output, or
rerun it on its own.

`/collect` keeps the list of stories you test in `test-cases/config.json`.
The later stages work on that list when you give them no story keys, and
the Jira report credits the tester from the setup.

| Stage | Reads | Writes |
| --- | --- | --- |
| `/setup [sheet-url] [tabs...]` (once) | The Jira site and its statuses, and the sheet's tabs, header row, and recording instructions | The column mapping in `config.json`, the rules in `context.md`, and the instructions in `instructions-snapshot.json` |
| `/collect [KEY...]` | The Jira stories (description, acceptance criteria, status, links) and their sheet rows | The list of stories in `config.json`, and `source.md` per story, a verbatim snapshot |
| `/prepare [KEY...]` | `source.md` | `cases.json`, the reviewed test plan |
| `/test [KEY...]` | `cases.json` | `tests/<key>.e2e.ts` and `results.json` |
| `/report [KEY...]` | `results.json`, `context.md` | Results in the sheet, plus a Jira comment or Bugs, logged in `report.md` |

## Setup: record the context once

Point `/setup` at the sheet and at the tabs that explain how to record a
result. Besides the instruction text, it reads what the sheet enforces
itself: dropdown values, colour rules, and cell notes. It then proposes:

- the column mapping, including the result columns
- the result states, and which pipeline outcome maps to each (passed →
  `Pass`, app defect → `Fail`, and so on)
- where results go (the case's own row or a log tab), with their formats,
  colours, and how a Jira defect is referenced
- which instructions the pipeline can't follow automatically, so report
  reminds the tester of them
- what to post in Jira per result, if the sheet says so. That replaces
  report's default comment-or-Bug routing.

It handles both kinds of test sheet: one row per test case, and one row per
Jira ticket, where the cases come from the ticket's acceptance criteria and
results are combined into the ticket's row. Tabs can have their own column
mapping. Context tabs, such as charters with test data and
variants, feed `/prepare` and `/test`. Only instruction content is watched,
not the columns the team updates daily.

Rules the instructions don't settle are marked as proposals. After you
confirm, the rules are saved to `test-cases/context.md`, and every later
stage follows them. Run it again whenever you want to change the rules.

The context stays current on its own: every `/collect` re-reads the
instructions and compares them with the snapshot taken at setup. When they
changed, it shows the difference and asks you to re-confirm the rules
before collecting.

### Without a sheet

The sheet is optional: an add-on in the UI, or `/setup no-sheet` in Claude
Code. `config.json` then holds `"sheet": null`, and every stage skips its
sheet part:

- `/collect` reads the stories from Jira only.
- `/prepare` writes every case from the acceptance criteria.
- `/test` records the story's combined result in `results.json`.
- `/report` only posts to Jira. When there is nothing to post, such as a
  story where every case passed, the story is done after the draft.
- `/status` compares Jira with `results.json`.

The recording rules start from defaults (Passed, Passed with remarks,
Failed, Blocked, Not testable), which you can change during setup. To link
a sheet later, use Connect a sheet in the UI, or run `/setup <sheet-url>`.

### From the local UI

A new checkout can also be set up in the UI (`npm run ui`, then **Set up
TestPilot**), in three steps:

1. **Connect Jira.** Choose the company's Jira server and sign in from the
   page. TestPilot looks up the site, your name and the statuses, and you
   confirm them, with the statuses tested tickets go to and the recording
   rules.
2. **Import stories**, by key or Jira link. TestPilot looks up the titles
   and collects the stories. You can skip this and add stories later from
   the inbox.
3. **Connect a test environment** (optional): the address automated cases
   run on, saved as `APP_URL` in `.env.e2e`. The page never shows or changes
   anything else in that file.

**Connect a sheet** is an add-on below the steps, and in Settings. A
read-only run drafts the columns and rules in `test-cases/.setup.json`. You
review the draft, correct columns, comment on rules and answer open
questions. Corrections go through a new run, so the columns and the rules
always match. Nothing changes in `config.json` or `context.md` until you
save. With a sheet, a sync can also import every story on your name with a
Jira status you choose. To change a connected sheet, run `/setup` in Claude
Code.

## Collect

Adds stories to your list and saves their raw inputs. Mix any of these:

| Input | Selects |
| --- | --- |
| `SHOP-123 SHOP-130`, or Jira links | Those tickets |
| `jql:"project = SHOP AND sprint in openSprints()"` | The tickets the query returns, after your OK |
| Nothing | A refresh of the stories already in the list |

With a sheet, each ticket's rows come along. A row on another tester's name
is left out: the sheet decides who tests it.

For each story, it reads the acceptance criteria from a custom field, a
description section, or a checklist, and numbers them `AC1`, `AC2`, and so
on. This stage only reads from Jira and the sheet.

## Prepare

Turns each sheet row into a test case and links it to the acceptance
criteria it verifies. When an acceptance criterion has no sheet case, it
adds one. It marks each case as automatable with e2e or manual, and lists
ambiguities as open questions instead of guessing. You review the plan
before it is saved.

## Test

Writes one e2e test file per story and one test per automatable case. Each
test title starts with its case id, which is how results map back to
cases. Tests are tagged with the story key, so `npx e2e run --tag SHOP-123`
runs one story. The skill then runs
the tests and sorts every failure into one of three kinds:

- **Test defect**: the test itself is wrong. The skill fixes the test and
  reruns it.
- **Environment**: the app can't be reached, the model isn't configured, or
  data is missing. The skill stops and tells you.
- **App defect**: the app does something the case says it shouldn't. Only
  these become findings.

The skill never loosens an assertion to turn a real defect green.

## Report

Records **every** result in the sheet, following `context.md`: the state,
the other result fields in their formats, colours where the sheet doesn't
apply them itself, and references to the Jira defects. Before writing, it
re-checks the target cells, so it doesn't overwrite a result someone
recorded in the meantime. Afterwards it reads the cells back to confirm.
It only touches the cells of the cases in this report.

For Jira, it routes each app defect:

- **Comment on the story** when the failure breaks one of the story's own
  acceptance criteria and the story is still open. All of these go into one
  comment.
- **New Bug, linked to the story** when the failure is outside the story's
  acceptance criteria (a regression, or a side effect elsewhere in the app),
  or when the story is already Done.

A report waits until every case has a result, with one exception: a story
that already failed can go out right away with **Report findings now** in
the UI. The report then names what wasn't tested.

Every comment and Bug says who tested it ("Tested by Anna"). Before drafting, the skill checks for existing
comments and open Bugs that already cover the finding.

The sheet updates and the Jira drafts are shown together. **Nothing is
written until you confirm.** Jira goes first, so the sheet can reference
the new Bug keys. Claude can't start this skill on its own initiative: you
have to type `/report`.

## Connections

Jira goes through one Atlassian MCP server per company, each signed in to
that company's site only (see the README's installation steps).

The skills use the Google Sheets connector on claude.ai. To use Google's own
[Sheets MCP server](https://developers.google.com/workspace/sheets/api/guides/configure-mcp-server)
instead, you need your own Google Cloud OAuth client, and the tool names in
the skills then need to change.

## Files

```text
.claude/skills/        pipeline skills (and a link to the e2e skill)
.agents/skills/e2e/    the e2e skill, written by `npx e2e init`
e2e.config.example.ts  app target, accounts and model; copy to e2e.config.ts (git-ignored)
tests/                 generated e2e tests (git-ignored, apart from example.e2e.ts)
test-cases/            pipeline working files (git-ignored)
.e2e/                  run output: report, traces, cache (git-ignored)
ui/                    the local UI (`npm run ui`)
scripts/               `npm run rerun`, and the result helpers it shares with the UI
```

`test-cases/` is git-ignored on purpose. It holds Jira story content,
sheet rows, the sheet's instructions and recording rules, and test results,
which don't belong in a public repository. The same goes for each project's
tests, QA notes and accounts.
