import { type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getUserFriendlyError } from "@/lib/errorHandler";

export async function saveCommissionOtherCost(
  organizationId: string,
  projectId: string,
  amount: number | null,
) {
  if (amount !== null && !Number.isFinite(amount)) throw new Error("Invalid amount");
  const { data, error } = await supabase.rpc("save_commission_other_cost", {
    p_organization_id: organizationId,
    p_project_id: projectId,
    p_amount: amount ?? 0,
  });
  if (error) throw error;
  return data;
}

export async function invalidateOtherCostQueries(queryClient: QueryClient, projectId: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["commission-report-other-costs"] }),
    queryClient.invalidateQueries({ queryKey: ["commission-other-costs", projectId] }),
    queryClient.invalidateQueries({ queryKey: ["pl-other-costs", projectId] }),
  ]);
}

export function otherCostErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "23505") return "This job already has an Other amount. Edit the existing cost instead of adding another.";
  if (code === "P0001") return "This total contains itemized costs. Edit them in the project's Commission tab.";
  return getUserFriendlyError(error);
}