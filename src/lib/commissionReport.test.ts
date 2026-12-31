import { describe, expect, it } from "vitest";
import {
  getMissingConcreteInvoiceEntries,
  type CommissionConcreteEntry,
} from "./commissionReport";

const entry = (
  overrides: Partial<CommissionConcreteEntry> = {}
): CommissionConcreteEntry => ({
  id: "entry-1",
  scheduled_date: "2026-11-10",
  crew_yards_poured: 20,
  ready_mix_invoice_amount: null,
  phases: { name: "Footing", phase_type: "footing" },
  ...overrides,
});

describe("missing concrete invoice warnings", () => {
  it("flags an entry with yards and a null invoice amount", () => {
    expect(getMissingConcreteInvoiceEntries([entry()])).toEqual([
      {
        entryId: "entry-1",
        phaseName: "Footing",
        scheduledDate: "2026-11-10",
      },
    ]);
  });

  it("does not flag entries without recorded yards", () => {
    expect(
      getMissingConcreteInvoiceEntries([
        entry({ crew_yards_poured: null }),
        entry({ id: "entry-2", crew_yards_poured: 0 }),
      ])
    ).toEqual([]);
  });

  it("does not flag entered invoice amounts, including zero", () => {
    expect(
      getMissingConcreteInvoiceEntries([
        entry({ ready_mix_invoice_amount: 4255.56 }),
        entry({ id: "entry-2", ready_mix_invoice_amount: 0 }),
      ])
    ).toEqual([]);
  });

  it("keeps phase and date details for multiple missing entries", () => {
    expect(
      getMissingConcreteInvoiceEntries([
        entry(),
        entry({
          id: "entry-2",
          scheduled_date: "2026-11-12",
          crew_yards_poured: 64,
          phases: { name: "Walls", phase_type: "wall" },
        }),
      ])
    ).toEqual([
      {
        entryId: "entry-1",
        phaseName: "Footing",
        scheduledDate: "2026-11-10",
      },
      {
        entryId: "entry-2",
        phaseName: "Walls",
        scheduledDate: "2026-11-12",
      },
    ]);
  });
});
