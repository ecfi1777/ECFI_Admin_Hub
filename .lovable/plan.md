# Prevent duplicate Other amounts in the Commission Report

## Intended behavior
Changing the Other $ number replaces the previously saved number. Repeated edits must not append costs or unexpectedly increase the total. Keep 6804 Melody Lane at its confirmed $11,000.

## Confirmed findings
- The report currently decides whether to insert or update using its previously fetched costs. After saving Other $, it does not refresh that costs list.
- The report sums all related costs and disables editing when more than one row exists.
- Project Commission and P&L screens deliberately support itemized costs using the same source.
- A live query found duplicate rows named Other on 14 additional projects. Their correct amounts have not been confirmed.

## Changes
1. Make report saves replace the existing Other amount using a fresh, protected save operation, rather than deciding from an outdated list.
2. Prevent overlapping saves from creating multiple Other entries, including edits from separate browser tabs.
3. Refresh the report and related project financial views after a successful save. If saving fails, remove the optimistic display change and show an error rather than leaving an unsaved total visible.
4. Preserve intentional itemized costs on project screens. Do not overwrite or delete them through the report. Where multiple costs already exist, explain that the amount is an itemized total and link to its details.
5. Leave the 14 other projects' existing duplicates unchanged. Any cleanup requires confirmation of their intended amounts.

## Technical details
- Add an organization-scoped authenticated save function that verifies financial edit permissions, serializes saves per project, and reads current Footings & Walls costs before updating or inserting.
- Refuse to add another report-generated Other row when multiple existing Other rows need review.
- Keep the current shared costs source; do not replace the itemized-cost architecture or change financial formulas.
- Invalidate the report Other-cost query and the project Commission/P&L cost queries after saving.

## Verification
- Tests: first entry creates one amount; second entry replaces it; repeated/concurrent saves do not duplicate it; existing itemized costs are protected; unauthorized saves fail.
- Browser check on a temporary test project: enter, change, and reload Other $; verify a single saved amount and matching project financial totals. Remove only test data created for this check.
- Confirm 6804 Melody Lane remains one $11,000 entry, and run the project checks.
