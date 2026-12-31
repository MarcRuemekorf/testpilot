# TestPilot

Test Jira stories end to end with Claude Code: from the acceptance criteria
and the team's test sheet to e2e tests, results in the sheet, and defects
in Jira.

## Highlights

- **From story to report in four commands**: `/collect`, `/prepare`,
  `/test` and `/report` take a Jira story from its acceptance criteria to
  recorded results.
- **Follows your sheet's own rules**: `/setup` reads how the team records
  results (columns, states, colours, dropdowns) and every stage keeps to it.
  No test sheet? It works from Jira alone.
- **Nothing is written without your OK**: you review each plan, and the
  sheet updates and Jira posts are shown as a draft before anything is
  posted.
- **Real defects stay red**: failures are sorted into test, environment and
  app defects, and an assertion is never loosened to make a test pass.
- **Black-box only**: every case is tested from the outside, the way a user
  or a browser sees the app, without its source code or database.
- **A local UI**: an inbox of your stories, each with its plan, results and
  report, and buttons that run the stages for you.

## Overview

TestPilot collects acceptance criteria from Jira and test cases from a
Google Sheet, turns them into [e2e](https://e2e.com) tests, runs those
tests against your app, records the results in the sheet the way the
sheet's own instructions say, and reports the defects it finds back to
Jira. The sheet is optional: without one, stories and cases come from Jira,
and results stay in TestPilot.

```mermaid
flowchart LR
    S[(Google Sheet)] --> SU["/setup (once)"]
    SU -->|context.md| C
    T([Story keys]) --> C
    J[(Jira story)] --> C
    S --> C
    C["/collect"] -->|source.md| P["/prepare"]
    P -->|cases.json| R["/test"]
    R -->|results.json| B["/report"]
    B -->|every result| SR[Sheet results]
    B -->|in scope| CM[Comment on story]
    B -->|out of scope| BUG[New linked Bug]
```

Each stage is a [Claude Code skill](https://code.claude.com/docs/en/skills).
The stages hand off through files in `test-cases/<STORY-KEY>/`, so you can
inspect any stage, edit its output, or rerun it on its own.

| Stage | What it does |
| --- | --- |
| `/setup` (once) | Connects Jira, and learns the sheet's columns and recording rules |
| `/collect` | Adds stories to your list and saves their criteria and sheet rows |
| `/prepare` | Writes a reviewed test plan, with open questions instead of guesses |
| `/test` | Writes and runs the e2e tests, and sorts every failure |
| `/report` | Records every result in the sheet, and posts defects to Jira |

What each stage reads and writes, and how it decides, is in
[docs/pipeline.md](docs/pipeline.md).

### Author

Made by [Marc Ruemekorf](https://github.com/MarcRuemekorf).

## Usage

In a Claude Code session in this directory:

```text
/setup https://docs.google.com/spreadsheets/d/<id>/edit "How to test"   # or: /setup no-sheet
/collect SHOP-123 SHOP-130
/prepare
/test
/report
```

`/setup` is needed once, or use **Set up TestPilot** in the local UI.
After that, add stories with `/collect`, by key or Jira link. Without
story keys, each stage works on every story in your list. Give keys to work
on specific stories: `/test SHOP-123`.

You can also ask in plain words, such as "collect SHOP-123 and prepare it".
The first three skills start from a request like that.
The report skill only runs when you type its command.

Prefer buttons? Open the local UI:

```bash
npm run ui    # http://127.0.0.1:4321, reachable from this machine only
```

To run a story's existing tests again without Claude, and record the
outcome the way `/test` does:

```bash
npm run rerun SHOP-123
```

## Installation

You need Node.js, [Claude Code](https://code.claude.com), access to the
Jira site, and, if you use a test sheet, a Google account that can edit it.

1. **Install dependencies**: `npm install`.

2. **Connect Jira**, with one Atlassian MCP server per company, in local
   scope (private to you and not stored in the repo):

   ```bash
   claude mcp add --scope local --transport http atlassian-<company> https://mcp.atlassian.com/v2/mcp
   ```

   Start a new Claude Code session, run `/mcp`, select the server and sign
   in. On Atlassian's consent screen, **choose that company's site**, so
   each server only reaches its own company's Jira. `/setup` records which
   server belongs to each sheet, and the pipeline never uses another.

3. **Connect Google Sheets** (skip this without a sheet): the Google Sheets connector on claude.ai
   (Settings > Connectors), with a Google account that can edit your sheet.
   For Google's own Sheets server instead, see
   [docs/pipeline.md](docs/pipeline.md#connections).

4. **Point e2e at your app and a model.** Copy `e2e.config.example.ts` to
   `e2e.config.ts` and `.env.e2e.example` to `.env.e2e`, and list your test
   accounts in both. Set the app's URL and a key for the Vercel AI Gateway,
   which runs the agent steps, then check the setup:

   ```bash
   export APP_URL=https://staging.example.com
   export AI_GATEWAY_API_KEY=...
   npx e2e doctor
   ```

   To use another model provider, see the
   [e2e models docs](https://e2e.com/docs/models).

5. **Approve the `e2e` MCP server** when Claude Code asks in your first
   session. It lets Claude walk your app live while writing tests.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/MarcRuemekorf/testpilot/issues).
TestPilot is a personal tool, so changes to it are by arrangement.
