---
name: collect
description: Collects the raw inputs of the stories to test - Jira stories (description, acceptance criteria, status, links) from the local Atlassian MCP server and, when a sheet is linked, their test-case rows from a Google Sheet - saving them verbatim to test-cases/<STORY-KEY>/source.md and the list of stories to test-cases/config.json. Takes story keys, Jira links or JQL; without arguments it refreshes the stories already in the list. Use when asked to collect, add, import, fetch, or gather stories, test cases or acceptance criteria, or as the first step before prepare.
argument-hint: "[STORY-KEY or Jira link...] [jql:\"...\"]"
---

# Collect test cases

First stage of the TestPilot pipeline:

1. **collect** (this skill) → the list of stories in `test-cases/config.json`, and `test-cases/<KEY>/source.md` per story
2. prepare → `test-cases/<KEY>/cases.json`
3. test → `tests/<key>.e2e.ts`, `test-cases/<KEY>/results.json`
4. report → Jira comment or Bug, logged in `test-cases/<KEY>/report.md`

This skill only **reads** from Jira and Google Sheets. It never writes to either.

## Connections

- **Jira**: only the local MCP server named in `jira.server` of
  `test-cases/config.json` (one per company, such as `atlassian-company`), and
  only the site in `jira.site`. Pass `jira.cloudId` as `cloudId` on every
  call. Use its direct tools `getJiraIssue` and `searchJiraIssuesUsingJql`
  (as `mcp__<server>__<tool>`). For anything else, call `discover` and then
  `executeRead` with the discovered operation name. This skill never calls
  `executeWrite` or `executeDestructive`.
  - If the server needs authentication, stop and tell the user to run
    `/mcp`, select that server, and sign in.
  - Never fall back to another company's server or to the
    `claude_ai_Atlassian` connector, even if a story isn't found. A key
    that isn't on this site belongs to another company, or doesn't exist.
    Say so and leave it out.
- **Google Sheets**: the claude.ai Google Sheets connector, with tools
  `mcp__claude_ai_Google_Sheets__get_spreadsheet` (tabs and dimensions) and
  `mcp__claude_ai_Google_Sheets__get_values` (cell ranges). If they are deferred,
  load both in one ToolSearch call (`select:` with both names). Never call the
  connector's write tools (`append_values`, `update_values`, `batch_clear_values`,
  `update_spreadsheet`, ...) from this skill.

## Without a sheet

No `sheet` in `config.json`, or `"sheet": null`, means no sheet is linked:
that is a complete setup, so don't ask for a sheet or run setup for it.
Load no Sheets tools, and skip everything below about rows, tabs, columns,
context tabs, the tester's name on a row, and the check of the Jira
assignee against the sheet's testers. In `source.md`, write
`- Sheet: none linked`, and leave out "Sheet rows" and "Context". The
report back has no rows and no sheet to-dos.

## The list of stories

`stories` in `config.json` holds the keys this checkout tests. The later
stages work on all of them when they get no keys. Collect adds the stories
it collected; nothing is replaced. The tester takes a story out by
archiving it in the TestPilot UI.

- **Tester**: always `tester` in `config.json`, recorded by setup. Collect
  doesn't take a tester as input: to change it, run setup again.
- **An older `config.json`** has a `session` block instead. Move its
  `stories` to the top-level `stories`, and drop the rest of the block.

## Which stories

| Input | Selects |
| --- | --- |
| Story keys (`SHOP-123`) or Jira links | Those tickets |
| `jql:"..."` | The tickets the query returns |
| Nothing | A **refresh**: the stories already in `stories`, plus the sheet import when it's on (below) |

- A link must be on `jira.site`. A link to another site belongs to another
  company: say so and leave it out.
- Asked in other words ("everything for checkout"), search Jira with a
  query that fits, and show the query and what it finds. Never add stories
  from a search the user hasn't seen.
- **Confirm a search before collecting**: show each story with its summary,
  status, and number of sheet rows. With more than ten stories, ask first
  whether it is meant to be that wide. Keys and links the user gave need no
  confirmation, and neither does a refresh.
- **A key is collected as itself**, with its own description, acceptance
  criteria and rows, also when it's a sub-task or a bug. Name the parent
  story in `source.md` as context only (on the Epic line, as "Parent: <key>
  <summary> (<status>)"). When a sub-task has no acceptance criteria of its
  own, say so and suggest adding its parent.
- **Archived stories** (a folder in `test-cases/.archive/`) stay out of a
  search, a refresh and the sheet import: name them. When the key of one is
  given, ask the tester to restore it in the UI first, so its earlier work
  comes back instead of a fresh folder.

With a sheet, also:

- **Take every row whose story key is the ticket's**, whatever tab it is in.
  Compare keys and names case-insensitively, with whitespace trimmed.
- **Check the tester's name on those rows.** Compare each row's tester
  column with `tester`. A name among several (`Olivier & Marc`) counts as a
  match. Collect never writes the name, and never maps the tester onto a
  Jira field such as assignee. If the sheet has no tester column, skip this
  check and say so.
  - **Empty**: the row is collected. Tell the tester to put their name in
    the tester column of that row (tab and row number).
  - **Someone else's name**: the row is never collected, whatever the
    request. Warn, naming the row (tab, row number, key) and who it is
    assigned to, and give the follow-up: agree it with that tester, change
    the name in the sheet, then collect again. The sheet decides who tests
    a row, so collect offers no way around it. (The TestPilot UI's Collect
    button on a story's page writes the tester's name in that one Tester
    cell after the tester confirms; this skill never does.)
- **Check the Jira assignee too.** A ticket assigned in Jira to **another
  tester** is left out like a row with someone else's name, even when its
  sheet row is empty. The testers are the values of the sheet's tester
  dropdown (or the distinct names in its tester columns); compare the
  assignee's display name with them by first name, case-insensitively. An
  assignee who isn't a tester (a developer) doesn't count.
- **The sheet import**: `sheetImport` in `config.json` is `null` (off) or
  `{ "status": "<Jira status>" }`. When it's on, a refresh also adds the
  tickets whose row holds the tester's name and whose Jira status is that
  one. When that would add more than ten, add none, list them, and ask
  which ones to add.

## Steps

1. **Load the context.** Read `test-cases/config.json` (the Jira site, the
   tester, the list of stories, and the sheet's column mapping) and
   `test-cases/context.md`. If either is missing, or there is no `tester`,
   the pipeline isn't set up yet: follow the setup skill
   (`.claude/skills/setup/SKILL.md`) first, then continue here.
   - If `jira.cloudId` is missing or `null` (the site is pending), stop.
     Tell the user to sign in to `jira.server` with `/mcp` and run `/setup`
     again to verify the site. Never collect against an unverified site.
2. **Resolve the stories**, as above.
3. **Read their rows.** Read every row of the test-case tabs once, keeping
   each row's 1-based sheet row number and its tab, then filter locally
   rather than reading tab by tab per story.
   - Each tab has its own column mapping (`sheet.tabs[].columns`). Use the
     mapping of the tab a row comes from.
   - Leave out rows that `skip` marks as not to test, and rows the
     context's ground rules exclude (such as tickets on hold). List them
     as skipped, with the reason.
   - With `rowModel: "ticket"`, each row is a story: the row's key is the
     story, and its cases come from the story's acceptance criteria in
     prepare.
4. **Collect each story.** Fetch the issue and record: key, URL, summary,
   issue type, status **and status category** (the report skill uses the
   status category), project key, description, acceptance criteria,
   components, labels, fix versions, linked issues (key, link type,
   summary, status), the parent epic, and the attachments.
   - **Attachments**: list them only (fetch the issue with the `attachment`
     field): id, file name, type, size, who added it and when. Never
     download one here. Most are extra context, so the tester fetches a
     story's attachments when needed, with the Fetch attachments button on
     its page in the TestPilot UI.
   - Acceptance criteria may be in a custom field, in a description section
     ("Acceptance criteria", "AC", "Given/When/Then"), or in a checklist.
     Look in all three. Copy them **verbatim**, number them `AC1`, `AC2`, ...
     in the order they appear, and note which field they came from. If you
     find none, say so explicitly. Do not invent them here.
5. **Write `test-cases/<KEY>/source.md`** for each story, overwriting any
   previous one (format below). When `sheet.contextTabs` exist, read each
   context tab once and add the entry that matches the topic of the
   story's own row (its `topic` column, for example a charter) under
   "Context", verbatim. A row without a topic gets no entry. A context tab
   with `matchBy: "storyKey"` is matched on the story's key in its
   `keyColumn` instead (for example a team's status list), with its header
   in `headerRow`; add the matching row, or nothing when the key isn't
   there. Context tabs are never written. Copy everything verbatim: no summarizing,
   rewording, or fixing of typos. The prepare stage interprets. This stage
   records.
6. **Save the list**: add the collected keys to `stories` in
   `test-cases/config.json`, and leave everything else in it as it is. A
   story that couldn't be collected is not added.
7. **Report back** in a few lines: per story its status, the number of ACs
   (and where they came from), and the number of rows. Repeat the sheet
   to-dos: rows still missing the tester's name, and the rows left out
   because they are assigned to someone else, with the follow-up to take
   one over. Also list anything missing or odd: no ACs, no rows, rows that
   reference ACs that don't exist, or a story already Done. Then suggest
   `/prepare`, which with no argument prepares every story in the list.

## `test-cases/config.json`

Setup writes everything except `stories` (see the setup skill). This skill
reads it all and only writes `stories`:

```json
{
  "jira": { "...": "from setup" },
  "tester": "Anna",
  "sheet": null,
  "sheetImport": null,
  "instructions": { "...": "from setup" },
  "stories": ["SHOP-123", "SHOP-130"]
}
```

This file is git-ignored with the rest of `test-cases/`. It holds the
tester's name and the sheet id, so keep it out of the public repo.

## `source.md` format

```markdown
# <KEY>: <summary>

- URL: <url>
- Type: <issue type> · Status: <status> (category: <To Do|In Progress|Done>)
- Project: <project key> · Epic: <key or none> · Components: <...> · Labels: <...> · Fix versions: <...>
- Tester: <tester>
- Collected: <ISO timestamp>
- Sheet: <url>, tab "<tab>", rows <n, m, ...> (tester name missing on rows <...>, or none)

## Description

<verbatim>

## Acceptance criteria (source: <field name | description section | checklist | none found>)

- AC1: <verbatim>
- AC2: <verbatim>

## Linked issues

| Key | Link type | Summary | Status |
| --- | --- | --- | --- |

## Attachments

| Id | File | Type | Size | Added |
| --- | --- | --- | --- | --- |
| <attachment id> | <file name> | <mime type> | <size, such as 1.2 MB> | <author>, <DD-MM-YYYY> |

<or "None." when the story has no attachments>

## Sheet rows

| Tab | Row | <header 1> | <header 2> | ... |
| --- | --- | --- | --- | --- |

## Context (from <context tab>, entry <topic>)

<the matching entry, verbatim, one line per column: "<header>: <value>">
```
