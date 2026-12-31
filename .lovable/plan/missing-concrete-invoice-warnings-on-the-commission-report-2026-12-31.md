# Missing concrete invoice warnings on the Commission Report

## Goal

Make it clear when a job's Concrete $ total is incomplete because concrete yards have been recorded but one or more ready-mix invoice amounts have not been entered.

## Current behavior

The Commission Report already loads each qualifying project's Footings & Walls schedule entries. It sums `crew_yards_poured` for yardage and sums `ready_mix_invoice_amount` for Concrete $, treating a missing invoice amount as zero. The Concrete $ cell currently shows the resulting amount without any missing-invoice indicator.

## Changes

### Job-level warning

- Keep the existing Concrete $ amount visible and unchanged.
- When an included schedule entry has concrete yards recorded but no ready-mix invoice amount, add an amber warning icon and the visible text **Invoice missing** beside/below the job's Concrete $ amount.
- The warning details will identify the incomplete entries by phase and scheduled date, for example: **Footing — 11/10/2026; Walls — 11/12/2026**.
- Use an accessible tooltip/popover so the details are available by keyboard and touch as well as mouse.

### Crew total and report note

- If any job in a crew has this warning, add a smaller amber warning marker to that crew's Concrete $ total.
- Add a short note beneath the report instructions: **Amber warning: concrete yards are recorded, but at least one ready-mix invoice amount is missing. Concrete $, COGS and gross profit may be incomplete until the invoice is entered.**

### Warning rule

- Inspect only the non-deleted, non-cancelled Footings & Walls entries already included in the report.
- Flag an entry when `crew_yards_poured` is greater than zero and `ready_mix_invoice_amount` is null.
- Do not flag setup/strip-style entries with no recorded yards.
- Treat an entered numeric zero as an entered value rather than a missing value; the warning is for an empty invoice amount.
- Remove the warning automatically once the invoice amount is entered and the report data refreshes.

## Technical details

- Update `src/components/reports/CommissionReport.tsx` to select the phase name needed for the warning details, derive missing-invoice details per project row, and render the job, crew-total and report-level indicators.
- Extract the warning rule into a small pure helper in `src/lib/commissionReport.ts` so it can be tested independently.
- Add `src/lib/commissionReport.test.ts` covering: yards with a null amount are flagged; entries with no yards are not flagged; entered amounts are not flagged; and multiple missing entries retain their phase/date details.
- No database, schema, RLS, calculation, project-editing or Excel-export changes.

## Verification

- Run the new unit tests and the existing typecheck/build checks.
- In the running app, open Reports → Commission Report → November 2026 → Crew 1200 and confirm Fischers Grant Lot 113 still shows Concrete $0.00, now with an invoice-missing warning identifying the 11/10 Footing and 11/12 Walls entries.
- Confirm a fully invoiced job has no warning and that entering the missing invoice amount clears it after the report refreshes.
