import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { invalidateOtherCostQueries, otherCostErrorMessage, saveCommissionOtherCost } from "./commissionOtherCosts";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));

describe("Commission Other amount saves", () => {
  beforeEach(() => { vi.mocked(supabase.rpc).mockReset(); });

  it("sends every changed amount through the protected save, never a cached insert decision", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "same-cost-id", error: null } as any);
    expect(await saveCommissionOtherCost("org", "project", 10500)).toBe("same-cost-id");
    expect(await saveCommissionOtherCost("org", "project", 11000)).toBe("same-cost-id");
    expect(supabase.rpc).toHaveBeenNthCalledWith(2, "save_commission_other_cost", {
      p_organization_id: "org", p_project_id: "project", p_amount: 11000,
    });
    expect(supabase.rpc).toHaveBeenCalledTimes(2);
  });

  it("clears the single amount to zero instead of creating an empty extra cost", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "cost", error: null } as any);
    await saveCommissionOtherCost("org", "project", null);
    expect(supabase.rpc).toHaveBeenCalledWith("save_commission_other_cost", {
      p_organization_id: "org", p_project_id: "project", p_amount: 0,
    });
  });

  it("does not treat a rejected unauthorized or itemized save as successful", async () => {
    for (const code of ["42501", "P0001"]) {
      vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code } } as any);
      await expect(saveCommissionOtherCost("org", "project", 11000)).rejects.toEqual({ code });
    }
    expect(otherCostErrorMessage({ code: "23505" })).toContain("Edit the existing cost");
    expect(otherCostErrorMessage({ code: "P0001" })).toContain("itemized costs");
  });

  it("refreshes the report and both project financial views", async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries").mockResolvedValue();
    await invalidateOtherCostQueries(client, "project");
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["commission-report-other-costs"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["commission-other-costs", "project"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["pl-other-costs", "project"] });
  });
});