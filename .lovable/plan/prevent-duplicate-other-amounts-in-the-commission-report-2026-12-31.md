# Prevent duplicate Other amounts in the Commission Report

## Intended behavior
Changing the Other $ number replaces the previously saved number. Repeated edits must not append costs or unexpectedly increase the total. Keep 6804 Melody Lane at its confirmed $11,000.

## Confirmed findings
- The report currently decides whether to insert or update using its previously fetched costs. After saving Other $, it does not refresh that costs list.
- The report sums all related costs and disables editing when more than one row exists.
- Project Commission and P&L screens deliberately support itemized costs using the same source.
- A live query found duplicate rows named Other on 14 additional projects. The owner instructed us to retain the latest entered amount for each affected job. The detailed query confirms distinct save timestamps in the duplicate pairs.

## Changes
1. Make report saves replace the existing Other amount using a fresh, protected save operation, rather than deciding from an outdated list.
2. Prevent overlapping saves from creating multiple Other entries, including edits from separate browser tabs.
3. Refresh the report and related project financial views after a successful save. If saving fails, remove the optimistic display change and show an error rather than leaving an unsaved total visible.
4. Preserve intentional itemized costs on project screens. Do not overwrite or delete them through the report. Where multiple costs already exist, explain that the amount is an itemized total and link to its details.
5. Correct all duplicate report-generated Other entries by keeping the most recently saved amount per organization, project, and section and removing older duplicate Other rows. Use updated_at, then created_at to establish the latest entry. Preserve separately named itemized costs. Re-query immediately before cleanup; if timestamps cannot establish a unique latest row, hold that group for review.
6. Verify that no duplicate Other groups remain and that each retained amount matches the latest pre-cleanup value. Keep 6804 Melody Lane at $11,000.

## Technical details
- Add an organization-scoped authenticated save function that verifies financial edit permissions, serializes saves per project, and reads current Footings & Walls costs before updating or inserting.
- After the approved data cleanup, add a database uniqueness safeguard for the single report-generated Other entry per organization, project, and section. Preserve the ability to record separately named itemized costs. Perform data-only cleanup separately from the schema migration.
- Update all paths that can save or rename a cost to Other so they respect this safeguard and report conflicts clearly.
- Keep the current shared costs source; do not replace the itemized-cost architecture or change financial formulas.
- Invalidate the report Other-cost query and the project Commission/P&L cost queries after saving.

## Verification
- Tests: duplicate cleanup retains the latest amount rather than the largest amount; first entry creates one amount; second entry replaces it; repeated/concurrent saves do not duplicate it; existing itemized costs are protected; unauthorized saves fail.
- Browser check on a temporary test project: enter, change, and reload Other $; verify a single saved amount and matching project financial totals. Remove only test data created for this check.
- Confirm 6804 Melody Lane remains one $11,000 entry, and run the project checks.
