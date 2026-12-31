export interface CommissionConcreteEntry {
  id: string;
  scheduled_date: string | null;
  crew_yards_poured: number | null;
  ready_mix_invoice_amount: number | null;
  phases?: {
    name?: string | null;
    phase_type?: string | null;
  } | null;
}

export interface MissingConcreteInvoiceEntry {
  entryId: string;
  phaseName: string;
  scheduledDate: string | null;
  projectLabel?: string;
}

/** Entries with recorded concrete yards but no ready-mix invoice amount. */
export function getMissingConcreteInvoiceEntries(
  entries: CommissionConcreteEntry[]
): MissingConcreteInvoiceEntry[] {
  return entries
    .filter(
      (entry) =>
        (entry.crew_yards_poured ?? 0) > 0 &&
        entry.ready_mix_invoice_amount == null
    )
    .map((entry) => ({
      entryId: entry.id,
      phaseName: entry.phases?.name || entry.phases?.phase_type || "Concrete entry",
      scheduledDate: entry.scheduled_date,
    }));
}
