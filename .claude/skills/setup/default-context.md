# Testing context

- Sheet: none linked · Captured: <ISO timestamp>

## Result states

| State | Meaning | Pipeline outcomes |
| --- | --- | --- |
| Passed | The case holds | passed |
| Passed with remarks | A smaller issue that doesn't block acceptance | app-defect that breaks no acceptance criterion |
| Failed | An acceptance criterion isn't met | app-defect that breaks an acceptance criterion |
| Blocked | It can't be tested now | environment |
| Not testable | It can't be checked from the outside | set by the tester only |
| In progress | No definite result yet | flaky |

`not-automated` and `skipped` have no state: the case has no result yet.

Allowed values: Passed, Passed with remarks, Failed, Blocked, Not testable, In progress

## Recording a result

- Where: `results.json` only; there is no sheet to write to
- One ticket, several cases: the worst result counts
- Every case needs a result before the ticket is reported

## Moving the ticket

- By hand, after the report: Passed and Passed with remarks → <passed>, Failed and Blocked → <failed>
