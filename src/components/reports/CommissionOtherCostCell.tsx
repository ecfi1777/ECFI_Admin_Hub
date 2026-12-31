import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateOtherCostQueries, otherCostErrorMessage, saveCommissionOtherCost } from "@/lib/commissionOtherCosts";

export function CommissionOtherCostCell({ organizationId, projectId, value }: {
  organizationId: string;
  projectId: string;
  value: number;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const save = useMutation({
    mutationFn: (amount: number | null) => saveCommissionOtherCost(organizationId, projectId, amount),
    onSuccess: async () => {
      await invalidateOtherCostQueries(queryClient, projectId);
      toast.success("Saved");
    },
    onError: async (error) => {
      toast.error(otherCostErrorMessage(error));
      await invalidateOtherCostQueries(queryClient, projectId);
    },
  });

  if (editing) return (
    <input
      aria-label="Other cost amount"
      autoFocus
      type="number"
      step="0.01"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        setEditing(false);
        const amount = draft === "" ? null : Number(draft);
        if (amount !== null && !Number.isFinite(amount)) {
          toast.error("Enter a valid amount.");
          return;
        }
        if ((amount ?? 0) !== value) save.mutate(amount);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setEditing(false);
      }}
      className="w-24 h-6 px-1 text-right text-xs border border-primary rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
    />
  );

  return (
    <button
      type="button"
      aria-label="Edit Other cost amount"
      disabled={save.isPending}
      onClick={() => { setDraft(String(value)); setEditing(true); }}
      title={save.isPending ? "Saving…" : "Click to edit"}
      className="hover:text-primary hover:underline decoration-dashed underline-offset-2 transition-colors disabled:opacity-50 disabled:cursor-wait"
    >
      ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </button>
  );
}