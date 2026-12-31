import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Download, Loader2, EyeOff, Eye, AlertTriangle } from "lucide-react";
import { format, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { toast } from "sonner";
import ExcelJS from "exceljs";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  getMissingConcreteInvoiceEntries,
  type MissingConcreteInvoiceEntry,
} from "@/lib/commissionReport";
import { ProjectDetailsSheet } from "@/components/projects/ProjectDetailsSheet";
import { useUserRole } from "@/hooks/useUserRole";
import { PayrollReconciliationBlock, type ReconPatch } from "@/components/reports/PayrollReconciliationBlock";
import { carryForward, carryForwardHistory, commissionDue, type PayrollRecon } from "@/lib/payrollReconciliation";

interface CommissionReportProps {
  month: number;
  year: number;
  organizationId: string;
}

// ── Formatters ──
const fmtCurrency = (val: number | null | undefined): string =>
  val != null
    ? `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "—";

const fmtPct = (val: number | null | undefined): string =>
  val != null ? `${(val * 100).toFixed(2)}%` : "—";

const fmtYards = (val: number | null | undefined): string =>
  val != null ? val.toFixed(1) : "—";

const fmtDate = (val: string | null | undefined): string => {
  if (!val) return "—";
  try {
    return format(parseISO(val), "M/d/yyyy");
  } catch {
    return "—";
  }
};

const MONTH_NAMES = [
  "", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ── Column definitions ──
const COLUMNS = [
  "Crew", "Builder", "Subdivision", "Lot #", "Ftg Date", "Ftg Total",
  "Wall Date", "Wall Total", "Base House", "Extras", "Total Invoice",
  "Total Yds", "Concrete $", "Other $", "Other %", "Labor Allow.",
  "Labor %", "Labor $/YD", "COGS", "Gross $", "Gross %",
];

interface ProjectRow {
  projectId: string;
  crewId: string;
  crewName: string;
  builder: string;
  subdivision: string;
  lotNumber: string;
  ftgDate: string | null;
  ftgTotal: number | null;
  ftgEntryId: string | null;
  wallDate: string | null;
  wallTotal: number | null;
  wallEntryId: string | null;
  baseHouse: number;
  extras: number;
  totalInvoice: number;
  totalYards: number;
  concreteCost: number;
  missingConcreteInvoices: MissingConcreteInvoiceEntry[];
  otherCosts: number;
  otherPct: number | null;
  laborAllow: number;
  laborPct: number | null;
  laborPerYd: number | null;
  cogs: number;
  gross: number;
  grossPct: number | null;
}

// ── Editable Cell ──
function EditableCell({
  value,
  onSave,
  prefix = "$",
  decimals = 2,
}: {
  value: number | null | undefined;
  onSave: (v: number | null) => void;
  prefix?: string;
  decimals?: number;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value?.toString() ?? "");

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        step="0.01"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false);
          onSave(draft === "" ? null : parseFloat(draft));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(value?.toString() ?? "");
            setEditing(false);
          }
        }}
        className="w-24 h-6 px-1 text-right text-xs border border-primary rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary"
      />
    );
  }

  return (
    <span
      onClick={() => {
        setDraft(value?.toString() ?? "");
        setEditing(true);
      }}
      title="Click to edit"
      className="cursor-pointer hover:text-primary hover:underline decoration-dashed underline-offset-2 transition-colors"
    >
      {prefix}
      {value != null
        ? Number(value).toLocaleString("en-US", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : "—"}
    </span>
  );
}


function MissingConcreteInvoiceWarning({
  entries,
  compact = false,
}: {
  entries: MissingConcreteInvoiceEntry[];
  compact?: boolean;
}) {
  if (entries.length === 0) return null;

  const label = `Missing concrete invoice amount for ${entries
    .map((entry) => `${entry.phaseName} ${entry.scheduledDate ?? ""}`)
    .join(", ")}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "inline-flex items-center gap-1 text-amber-600 hover:text-amber-700 dark:text-amber-400",
            compact ? "p-0.5" : "text-[10px] font-medium"
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          {!compact && <span>Invoice missing</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <div className="space-y-2">
          <p className="text-sm font-semibold">Concrete invoice amount missing</p>
          <p className="text-xs text-muted-foreground">
            Concrete $ does not include the following entries. COGS and gross
            profit may be incomplete.
          </p>
          <ul className="space-y-1 text-xs">
            {entries.map((entry) => (
              <li
                key={`${entry.entryId}-${entry.projectLabel ?? ""}`}
                className="flex justify-between gap-3"
              >
                <span>
                  {entry.projectLabel && (
                    <span className="block text-muted-foreground">
                      {entry.projectLabel}
                    </span>
                  )}
                  {entry.phaseName}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {fmtDate(entry.scheduledDate)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function CommissionReport({ month, year, organizationId }: CommissionReportProps) {
  const queryClient = useQueryClient();
  const startDate = format(startOfMonth(new Date(year, month - 1)), "yyyy-MM-dd");
  const endDate = format(endOfMonth(new Date(year, month - 1)), "yyyy-MM-dd");
  const [isExporting, setIsExporting] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isProjectSheetOpen, setIsProjectSheetOpen] = useState(false);

  const excludeMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const { error } = await supabase
        .from("projects")
        .update({ exclude_from_commission: true })
        .eq("id", projectId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-report-wall-anchor"] });
      queryClient.invalidateQueries({ queryKey: ["commission-report-all-entries"] });
      queryClient.invalidateQueries({ queryKey: ["commission-report-excluded"] });
      toast.success("Project excluded from commission report");
    },
    onError: () => {
      toast.error("Failed to exclude project");
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const { error } = await supabase
        .from("projects")
        .update({ exclude_from_commission: false })
        .eq("id", projectId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-report-wall-anchor"] });
      queryClient.invalidateQueries({ queryKey: ["commission-report-all-entries"] });
      queryClient.invalidateQueries({ queryKey: ["commission-report-excluded"] });
      toast.success("Project restored to commission report");
    },
    onError: () => {
      toast.error("Failed to restore project");
    },
  });
  const { canManage } = useUserRole();

  // ── Notes per crew, per month ──
  const { data: notesData } = useQuery({
    queryKey: ["commission-report-notes", organizationId, month, year],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_report_notes" as any)
        .select("crew_id, notes")
        .eq("organization_id", organizationId)
        .eq("month", month)
        .eq("year", year);
      if (error) throw error;
      return ((data || []) as unknown) as Array<{ crew_id: string; notes: string }>;
    },
    enabled: !!organizationId,
  });

  const notesByCrew = useMemo(() => {
    const m: Record<string, string> = {};
    (notesData || []).forEach((n) => { m[n.crew_id] = n.notes ?? ""; });
    return m;
  }, [notesData]);

  const saveNoteMutation = useMutation({
    mutationFn: async ({ crewId, notes }: { crewId: string; notes: string }) => {
      const { error } = await supabase
        .from("commission_report_notes" as any)
        .upsert(
          { organization_id: organizationId, crew_id: crewId, month, year, notes },
          { onConflict: "organization_id,crew_id,month,year" }
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-report-notes", organizationId, month, year] });
    },
    onError: () => toast.error("Failed to save note"),
  });

  // ── Payroll reconciliation (all months for org, for carry-forward) ──
  const { data: reconData } = useQuery({
    queryKey: ["commission-payroll-recon", organizationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commission_payroll_reconciliations")
        .select("crew_id, month, year, quickbooks_amount, payroll_used_amount, adjustment_notes, amount_paid, labor_allowance_snapshot, payment_notes")
        .eq("organization_id", organizationId);
      if (error) throw error;
      return (data || []) as PayrollRecon[];
    },
    enabled: !!organizationId && canManage,
  });

  const reconByCrew = useMemo(() => {
    const m: Record<string, PayrollRecon> = {};
    (reconData || []).forEach((r) => { if (r.month === month && r.year === year) m[r.crew_id] = r; });
    return m;
  }, [reconData, month, year]);

  const saveReconMutation = useMutation({
    mutationFn: async ({ crewId, laborAllow, patch }: { crewId: string; laborAllow: number; patch: ReconPatch }) => {
      const existing = reconByCrew[crewId];
      const { error } = await supabase
        .from("commission_payroll_reconciliations")
        .upsert(
          {
            organization_id: organizationId, crew_id: crewId, month, year,
            quickbooks_amount: existing?.quickbooks_amount ?? null,
            payroll_used_amount: existing?.payroll_used_amount ?? null,
            adjustment_notes: existing?.adjustment_notes ?? null,
            amount_paid: existing?.amount_paid ?? null,
            payment_notes: existing?.payment_notes ?? null,
            ...patch,
            labor_allowance_snapshot: laborAllow,
          },
          { onConflict: "organization_id,crew_id,month,year" }
        );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["commission-payroll-recon", organizationId] }),
    onError: () => toast.error("Failed to save payroll reconciliation"),
  });

  const savePastNoteMutation = useMutation({
    mutationFn: async ({ crewId, m, y, note }: { crewId: string; m: number; y: number; note: string }) => {
      const { error } = await supabase
        .from("commission_payroll_reconciliations")
        .update({ payment_notes: note || null })
        .eq("organization_id", organizationId).eq("crew_id", crewId).eq("month", m).eq("year", y);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["commission-payroll-recon", organizationId] }),
    onError: () => toast.error("Failed to save balance note"),
  });

  const [overrides, setOverrides] = useState<Record<string, {
    base_house?: number | null;
    extras?: number | null;
    other_costs?: number | null;
    labor_allow?: number | null;
    ftg_total?: number | null;
    wall_total?: number | null;
  }>>({});

  // ── Step 1: Wall-anchor entries (only wall phases in selected month) ──
  const { data: rawWallEntries, isLoading: loadingWallEntries } = useQuery({
    queryKey: ["commission-report-wall-anchor", organizationId, startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          id, scheduled_date, crew_id, crew_yards_poured,
          ready_mix_invoice_amount, project_id,
          crews(id, name),
          phases(pl_section, phase_type),
          projects!inner(
            id, lot_number, exclude_from_commission,
            builders(name, code),
            locations(name)
          )
        `)
        .eq("organization_id", organizationId)
        .eq("deleted", false)
        .eq("is_cancelled", false)
        .gte("scheduled_date", startDate)
        .lte("scheduled_date", endDate);
      if (error) throw error;
      return (data || []).filter((e: any) => {
        const s = e.phases?.pl_section;
        return (s === "footings_walls" || s === "both") && e.phases?.phase_type === "wall";
      }).filter((e: any) => !e.projects?.exclude_from_commission);
    },
  });

  const wallAnchorEntries = rawWallEntries || [];
  const projectIds = useMemo(
    () => [...new Set(wallAnchorEntries.map((e: any) => e.project_id).filter(Boolean))],
    [wallAnchorEntries]
  );

  // ── Step 1b: All F&W entries for qualifying projects (no date filter) ──
  const { data: rawAllEntries, isLoading: loadingAllEntries } = useQuery({
    queryKey: ["commission-report-all-entries", projectIds],
    queryFn: async () => {
      if (projectIds.length === 0) return [];
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          id, scheduled_date, crew_id, crew_yards_poured,
          ready_mix_invoice_amount, project_id,
          crews(id, name),
          phases(name, pl_section, phase_type),
          projects!inner(
            id, lot_number, exclude_from_commission,
            builders(name, code),
            locations(name)
          )
        `)
        .eq("organization_id", organizationId)
        .eq("deleted", false)
        .eq("is_cancelled", false)
        .in("project_id", projectIds);
      if (error) throw error;
      return (data || []).filter((e: any) => {
        const s = e.phases?.pl_section;
        return s === "footings_walls" || s === "both";
      });
    },
    enabled: projectIds.length > 0,
  });

  const allProjectEntries = rawAllEntries || [];

  // ── Step 2: Revenue, commissions, other costs ──
  const { data: revenueData, isLoading: loadingRevenue } = useQuery({
    queryKey: ["commission-report-revenue", projectIds],
    queryFn: async () => {
      if (projectIds.length === 0) return [];
      const { data, error } = await supabase
        .from("project_pl_revenue")
        .select("project_id, section, base_house, extras, sales_price, labor_override")
        .in("project_id", projectIds)
        .eq("section", "footings_walls");
      if (error) throw error;
      return data || [];
    },
    enabled: projectIds.length > 0,
  });

  const { data: commissionsData, isLoading: loadingCommissions } = useQuery({
    queryKey: ["commission-report-commissions", projectIds],
    queryFn: async () => {
      if (projectIds.length === 0) return [];
      const { data, error } = await supabase
        .from("project_commissions")
        .select("*")
        .in("project_id", projectIds);
      if (error) throw error;
      return data || [];
    },
    enabled: projectIds.length > 0,
  });

  const { data: otherCostsData, isLoading: loadingOther } = useQuery({
    queryKey: ["commission-report-other-costs", projectIds],
    queryFn: async () => {
      if (projectIds.length === 0) return [];
      const { data, error } = await supabase
        .from("project_other_costs")
        .select("project_id, amount, pl_section, id, description")
        .in("project_id", projectIds)
        .eq("pl_section", "footings_walls");
      if (error) throw error;
      return data || [];
    },
    enabled: projectIds.length > 0,
  });

  // ── Excluded projects for this month (wall entries exist but project is excluded) ──
  const { data: excludedProjects } = useQuery({
    queryKey: ["commission-report-excluded", organizationId, startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          project_id,
          crew_id,
          crews(id, name),
          phases(pl_section, phase_type),
          projects!inner(
            id, lot_number, exclude_from_commission,
            builders(name, code),
            locations(name)
          )
        `)
        .eq("organization_id", organizationId)
        .eq("deleted", false)
        .eq("is_cancelled", false)
        .gte("scheduled_date", startDate)
        .lte("scheduled_date", endDate);
      if (error) throw error;
      // Keep only wall entries for excluded projects
      const wallExcluded = (data || []).filter((e: any) => {
        const s = e.phases?.pl_section;
        return (s === "footings_walls" || s === "both") &&
          e.phases?.phase_type === "wall" &&
          e.projects?.exclude_from_commission === true;
      });
      // Deduplicate by project_id, keep crew info
      const seen = new Set<string>();
      return wallExcluded.filter((e: any) => {
        if (seen.has(e.project_id)) return false;
        seen.add(e.project_id);
        return true;
      });
    },
  });

  const isLoading = loadingWallEntries || loadingAllEntries || loadingRevenue || loadingCommissions || loadingOther;

  // ── Save handlers ──
  const handleSave = async (
    projectId: string,
    field: "base_house" | "extras" | "other_costs" | "labor_allow" | "ftg_total" | "wall_total",
    value: number | null,
    crewId: string,
    entryId?: string | null
  ) => {
    // Update local overrides immediately
    setOverrides((prev) => ({
      ...prev,
      [projectId]: { ...prev[projectId], [field]: value },
    }));

    try {
      if (field === "base_house" || field === "extras") {
        // Get current values from overrides or fetched data
        const rev = (revenueData || []).find((r: any) => r.project_id === projectId);
        const currentOverrides = overrides[projectId] || {};
        const newBaseHouse = field === "base_house"
          ? value ?? 0
          : currentOverrides.base_house ?? (rev as any)?.base_house ?? 0;
        const newExtras = field === "extras"
          ? value ?? 0
          : currentOverrides.extras ?? (rev as any)?.extras ?? 0;

        const { error } = await supabase.from("project_pl_revenue").upsert(
          {
            organization_id: organizationId,
            project_id: projectId,
            section: "footings_walls" as any,
            base_house: newBaseHouse,
            extras: newExtras,
            sales_price: (newBaseHouse ?? 0) + (newExtras ?? 0),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "project_id,section" }
        );
        if (error) throw error;
        toast.success("Saved");
      } else if (field === "other_costs") {
        // Find existing "Other" row or create one
        const existing = (otherCostsData || []).find(
          (c: any) => c.project_id === projectId && c.description === "Other"
        );
        if (existing) {
          const { error } = await supabase
            .from("project_other_costs")
            .update({ amount: value ?? 0, updated_at: new Date().toISOString() })
            .eq("id", (existing as any).id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("project_other_costs").insert({
            organization_id: organizationId,
            project_id: projectId,
            description: "Other",
            pl_section: "footings_walls" as any,
            amount: value ?? 0,
            display_order: 0,
          });
          if (error) throw error;
        }
        toast.success("Saved");
      } else if (field === "labor_allow") {
        // Prefer updating the existing commission row for this project (regardless
        // of stored crew_id) so we don't create a duplicate under the anchor crew.
        const existingComm =
          (commissionsData || []).find(
            (c: any) => c.project_id === projectId && c.crew_id === crewId
          ) ?? (commissionsData || []).find((c: any) => c.project_id === projectId);
        if (existingComm) {
          const { error } = await supabase
            .from("project_commissions")
            .update({
              override_amount: value,
              updated_at: new Date().toISOString(),
            })
            .eq("id", (existingComm as any).id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("project_commissions").upsert(
            {
              organization_id: organizationId,
              project_id: projectId,
              crew_id: crewId,
              override_amount: value,
              calc_method: "per_cy" as any,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "project_id,crew_id" }
          );
          if (error) throw error;
        }

        // Mirror into P&L labor_override for footings_walls so the P&L tab
        // (and its auto-suggested Rate per CY / % of Invoice) stay in sync.
        const rev = (revenueData || []).find((r: any) => r.project_id === projectId);
        const currentOverrides = overrides[projectId] || {};
        const baseHouse = currentOverrides.base_house ?? (rev as any)?.base_house ?? 0;
        const extras = currentOverrides.extras ?? (rev as any)?.extras ?? 0;
        const { error: plError } = await supabase.from("project_pl_revenue").upsert(
          {
            organization_id: organizationId,
            project_id: projectId,
            section: "footings_walls" as any,
            base_house: baseHouse,
            extras: extras,
            sales_price: (baseHouse ?? 0) + (extras ?? 0),
            labor_override: value,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "project_id,section" }
        );
        if (plError) throw plError;

        queryClient.invalidateQueries({ queryKey: ["pl-revenue", projectId] });
        queryClient.invalidateQueries({ queryKey: ["commission-saved", projectId] });
        toast.success("Saved");
      } else if (field === "ftg_total" || field === "wall_total") {
        if (!entryId) {
          toast.error("No schedule entry found to update");
          return;
        }
        const { error } = await supabase
          .from("schedule_entries")
          .update({ crew_yards_poured: value ?? 0 })
          .eq("id", entryId);
        if (error) throw error;
        toast.success("Saved");
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to save");
    }
  };

  // ── Build rows ──
  // Build lookup: projectId → array of other cost rows (for multi-row detection)
  const otherCostRows = useMemo(() => {
    const map: Record<string, any[]> = {};
    (otherCostsData || []).forEach((c: any) => {
      if (!map[c.project_id]) map[c.project_id] = [];
      map[c.project_id].push(c);
    });
    return map;
  }, [otherCostsData]);

  const { crewGroups } = useMemo(() => {
    if (!allProjectEntries.length) return { crewGroups: [] };

    const revenue = revenueData || [];
    const commissions = commissionsData || [];
    const otherCosts = otherCostsData || [];

    // Group entries by project
    const projectMap = new Map<string, any[]>();
    allProjectEntries.forEach((e: any) => {
      const pid = e.project_id;
      if (!projectMap.has(pid)) projectMap.set(pid, []);
      projectMap.get(pid)!.push(e);
    });

    const rows: ProjectRow[] = [];

    projectMap.forEach((entries, pid) => {
      const first = entries[0];
      const project = first.projects;

      const ftgEntry = entries.find((e: any) => e.phases?.phase_type === "footing");

      // Aggregate all wall entries: use last date, sum yards
      const wallEntries = entries
        .filter((e: any) => e.phases?.phase_type === "wall")
        .sort((a: any, b: any) => (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? ""));
      const lastWallEntry = wallEntries.length > 0 ? wallEntries[wallEntries.length - 1] : null;
      const aggregatedWallYards = wallEntries.reduce(
        (s: number, e: any) => s + (e.crew_yards_poured ?? 0),
        0
      );

      // Crew attribution: anchor to the wall entry that falls inside the report
      // month, then fall back to the latest wall, then footing, then any entry.
      const wallInMonth = wallEntries.find(
        (e: any) => e.scheduled_date >= startDate && e.scheduled_date <= endDate && e.crew_id
      );
      const anchorEntry =
        wallInMonth ??
        (lastWallEntry?.crew_id ? lastWallEntry : null) ??
        (ftgEntry?.crew_id ? ftgEntry : null) ??
        entries.find((e: any) => e.crew_id);
      const crewId = anchorEntry?.crew_id ?? "unknown";
      const crewName = anchorEntry?.crews?.name ?? "Unknown";

      const ov = overrides[pid];
      const ftgYards = ov?.ftg_total ?? ftgEntry?.crew_yards_poured ?? null;
      const wallYards = ov?.wall_total ?? (wallEntries.length > 0 ? aggregatedWallYards : null);
      const totalYards = (ftgYards ?? 0) + (wallYards ?? 0);
      const concreteCost = entries.reduce((s: number, e: any) => s + (e.ready_mix_invoice_amount ?? 0), 0);
      const missingConcreteInvoices = getMissingConcreteInvoiceEntries(entries);

      const rev = revenue.find((r: any) => r.project_id === pid);
      const baseHouse = ov?.base_house ?? (rev as any)?.base_house ?? 0;
      const extras = ov?.extras ?? (rev as any)?.extras ?? 0;
      const totalInvoice = baseHouse + extras;

      const projOtherCosts = ov?.other_costs ??
        otherCosts
          .filter((c: any) => c.project_id === pid)
          .reduce((s: number, c: any) => s + (c.amount ?? 0), 0);

      // Prefer commission stored under the anchor crew; otherwise fall back to
      // any commission for this project (crew attribution may have shifted).
      const comm =
        commissions.find((c: any) => c.project_id === pid && c.crew_id === crewId) ??
        commissions.find((c: any) => c.project_id === pid);

      let laborAllow = 0;
      if (ov?.labor_allow != null) {
        laborAllow = ov.labor_allow;
      } else if (comm?.override_amount != null) {
        laborAllow = comm.override_amount;
      } else if ((rev as any)?.labor_override != null) {
        laborAllow = (rev as any).labor_override;
      } else if (comm?.calc_method === "per_cy" && comm?.rate_per_cy) {
        laborAllow = totalYards * comm.rate_per_cy;
      } else if (comm?.calc_method === "pct_invoice" && comm?.pct_of_invoice) {
        laborAllow = totalInvoice * (comm.pct_of_invoice / 100);
      }

      const cogs = concreteCost + projOtherCosts + laborAllow;
      const gross = totalInvoice - cogs;

      rows.push({
        projectId: pid,
        crewId,
        crewName,
        builder: project?.builders?.code || project?.builders?.name || "",
        subdivision: project?.locations?.name || "",
        lotNumber: project?.lot_number || "",
        ftgDate: ftgEntry?.scheduled_date ?? null,
        ftgTotal: ftgYards,
        ftgEntryId: ftgEntry?.id ?? null,
        wallDate: lastWallEntry?.scheduled_date ?? null,
        wallTotal: wallYards,
        wallEntryId: lastWallEntry?.id ?? null,
        baseHouse,
        extras,
        totalInvoice,
        totalYards,
        concreteCost,
        missingConcreteInvoices,
        otherCosts: projOtherCosts,
        otherPct: totalInvoice > 0 ? projOtherCosts / totalInvoice : null,
        laborAllow,
        laborPct: totalInvoice > 0 ? laborAllow / totalInvoice : null,
        laborPerYd: totalYards > 0 ? laborAllow / totalYards : null,
        cogs,
        gross,
        grossPct: totalInvoice > 0 ? gross / totalInvoice : null,
      });
    });

    // Group by crew
    const grouped = new Map<string, { crewName: string; rows: ProjectRow[] }>();
    rows.forEach((r) => {
      if (!grouped.has(r.crewId)) grouped.set(r.crewId, { crewName: r.crewName, rows: [] });
      grouped.get(r.crewId)!.rows.push(r);
    });

    const crewGroups = Array.from(grouped.entries()).map(([crewId, g]) => {
      const totals = g.rows.reduce(
        (t, r) => ({
          baseHouse: t.baseHouse + r.baseHouse,
          extras: t.extras + r.extras,
          totalInvoice: t.totalInvoice + r.totalInvoice,
          totalYards: t.totalYards + r.totalYards,
          concreteCost: t.concreteCost + r.concreteCost,
          otherCosts: t.otherCosts + r.otherCosts,
          laborAllow: t.laborAllow + r.laborAllow,
          cogs: t.cogs + r.cogs,
          gross: t.gross + r.gross,
        }),
        { baseHouse: 0, extras: 0, totalInvoice: 0, totalYards: 0, concreteCost: 0, otherCosts: 0, laborAllow: 0, cogs: 0, gross: 0 }
      );
      return { crewId, crewName: g.crewName, rows: g.rows, totals };
    });

    // Sort crew groups: numeric crew names sorted ascending (ensures 800 < 1200)
    crewGroups.sort((a, b) => {
      const numA = parseInt(a.crewName, 10);
      const numB = parseInt(b.crewName, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      if (!isNaN(numA)) return -1;
      if (!isNaN(numB)) return 1;
      return a.crewName.localeCompare(b.crewName);
    });

    return { crewGroups };
  }, [allProjectEntries, revenueData, commissionsData, otherCostsData, overrides]);

  // ── Export to Excel ──
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Commission Report");

      const currencyFmt = '$#,##0.00';
      const pctFmt = '0.00%';

      for (const group of crewGroups) {
        // Crew header row
        const headerRow = sheet.addRow([`Crew ${group.crewName}`]);
        headerRow.font = { bold: true, size: 12 };
        headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5E6CC" } };
        sheet.mergeCells(headerRow.number, 1, headerRow.number, COLUMNS.length);

        // Column headers
        const colRow = sheet.addRow(COLUMNS);
        colRow.font = { bold: true, size: 9 };
        colRow.eachCell((cell) => {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8E8E8" } };
        });

        // Data rows
        for (const r of group.rows) {
          const row = sheet.addRow([
            r.crewName, r.builder, r.subdivision, r.lotNumber,
            fmtDate(r.ftgDate), r.ftgTotal, fmtDate(r.wallDate), r.wallTotal,
            r.baseHouse, r.extras, r.totalInvoice,
            r.totalYards, r.concreteCost, r.otherCosts,
            r.otherPct, r.laborAllow, r.laborPct, r.laborPerYd,
            r.cogs, r.gross, r.grossPct,
          ]);
          row.font = { size: 9 };
          // Currency format
          [9, 10, 11, 13, 14, 16, 18, 19, 20].forEach((col) => {
            row.getCell(col).numFmt = currencyFmt;
          });
          // Pct format
          [15, 17, 21].forEach((col) => {
            row.getCell(col).numFmt = pctFmt;
          });
        }

        // Totals row
        const t = group.totals;
        const totRow = sheet.addRow([
          `Total - Crew ${group.crewName}:`, "", "", "", "", "",
          "", "", t.baseHouse, t.extras, t.totalInvoice,
          t.totalYards, t.concreteCost, t.otherCosts,
          t.totalInvoice > 0 ? t.otherCosts / t.totalInvoice : null,
          t.laborAllow,
          t.totalInvoice > 0 ? t.laborAllow / t.totalInvoice : null,
          t.totalYards > 0 ? t.laborAllow / t.totalYards : null,
          t.cogs, t.gross, t.totalInvoice > 0 ? t.gross / t.totalInvoice : null,
        ]);
        totRow.font = { bold: true, size: 9 };
        [9, 10, 11, 13, 14, 16, 18, 19, 20].forEach((col) => {
          totRow.getCell(col).numFmt = currencyFmt;
        });
        [15, 17, 21].forEach((col) => {
          totRow.getCell(col).numFmt = pctFmt;
        });

        // Notes (if any)
        const noteText = notesByCrew[group.crewId];
        if (noteText && noteText.trim()) {
          const labelRow = sheet.addRow(["Notes:"]);
          labelRow.font = { bold: true, size: 9 };
          const noteRow = sheet.addRow([noteText]);
          noteRow.font = { size: 9 };
          noteRow.alignment = { wrapText: true, vertical: "top" };
          sheet.mergeCells(noteRow.number, 1, noteRow.number, COLUMNS.length);
        }

        // Payroll reconciliation (managers only)
        if (canManage) {
          const rec = reconByCrew[group.crewId];
          const allow = group.totals.laborAllow;
          const used = rec?.payroll_used_amount ?? null;
          const due = commissionDue(allow, used);
          const lines: [string, number | string | null][] = [
            ["QuickBooks commission payroll", rec?.quickbooks_amount ?? null],
            ["Payroll figure used", used],
            ["Labor allowance", allow],
            ["Commission due", due],
            ["Amount paid", rec?.amount_paid ?? null],
            ["Payment note", rec?.payment_notes?.trim() || null],
            ["Carry-forward (+ overpaid / − underpaid)", carryForward(reconData || [], group.crewId, month, year, allow)],
          ];
          sheet.addRow(["Payroll Reconciliation:"]).font = { bold: true, size: 9 };
          for (const [label, val] of lines) {
            const r = sheet.addRow([label, val]);
            r.font = { size: 9 };
            r.getCell(2).numFmt = currencyFmt;
          }
          if (rec?.adjustment_notes?.trim()) {
            const r = sheet.addRow(["Adjustment notes", rec.adjustment_notes]);
            r.font = { size: 9 };
            r.alignment = { wrapText: true, vertical: "top" };
            sheet.mergeCells(r.number, 2, r.number, COLUMNS.length);
          }
        }

        // Blank spacer
        sheet.addRow([]);
      }

      // Auto-width columns
      sheet.columns.forEach((col) => {
        col.width = 14;
      });
      if (sheet.columns[0]) sheet.columns[0].width = 20;

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Commission_Report_${MONTH_NAMES[month]}_${year}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Report exported");
    } catch (e) {
      console.error(e);
      toast.error("Failed to export report");
    } finally {
      setIsExporting(false);
    }
  };

  // ── Render ──
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading commission data...
      </div>
    );
  }

  if (wallAnchorEntries.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm space-y-2">
        <p>No wall entries found for {MONTH_NAMES[month]} {year}.</p>
        <p>Projects appear in the month their wall phase is scheduled. Make sure phases are tagged with Phase Type in Settings → Phases.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">
          Commission Report — {MONTH_NAMES[month]} {year}
        </h2>
        <Button onClick={handleExport} disabled={isExporting} size="sm">
          {isExporting ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Exporting...</>
          ) : (
            <><Download className="w-4 h-4 mr-2" />Export to Excel</>
          )}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground mb-2">
        Click Ftg Total, Wall Total, Base House, Extras, Other $, or Labor Allow. cells to edit — changes save automatically.
      </p>

      {crewGroups.some((group) =>
        group.rows.some((row) => row.missingConcreteInvoices.length > 0)
      ) && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">Concrete invoice missing:</span>{" "}
            Concrete yards are recorded, but at least one ready-mix invoice
            amount is missing. Concrete $, COGS and gross profit may be
            incomplete until the invoice is entered.
          </p>
        </div>
      )}

      {crewGroups.map((group, gi) => (
        <div key={group.crewId}>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-xs">
              <thead>
                {/* Crew header */}
                <tr className="bg-amber-500/20">
                  <td colSpan={COLUMNS.length + 1} className="px-3 py-2 font-bold text-foreground text-sm">
                    Crew {group.crewName}
                  </td>
                </tr>
                {/* Column headers */}
                <tr className="bg-muted">
                  <th className="px-1 py-1.5 w-8"></th>
                  {COLUMNS.map((col) => (
                    <th key={col} className="px-2 py-1.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.rows.map((r, ri) => (
                  <tr key={ri} className="border-t border-border hover:bg-muted/30">
                    <td className="px-1 py-1.5 text-center">
                      <button
                        onClick={() => excludeMutation.mutate(r.projectId)}
                        disabled={excludeMutation.isPending}
                        title="Exclude from commission report"
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                      </button>
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{r.crewName}</td>
                    <td
                      className="px-2 py-1.5 whitespace-nowrap cursor-pointer hover:text-primary hover:underline"
                      colSpan={3}
                      onClick={() => {
                        setSelectedProjectId(r.projectId);
                        setIsProjectSheetOpen(true);
                      }}
                      title="Open project details"
                    >
                      {r.builder} / {r.subdivision} / {r.lotNumber}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.ftgDate)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      <EditableCell
                        value={r.ftgTotal}
                        onSave={(v) => handleSave(r.projectId, "ftg_total", v, r.crewId, r.ftgEntryId)}
                        prefix=""
                        decimals={1}
                      />
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{fmtDate(r.wallDate)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      <EditableCell
                        value={r.wallTotal}
                        onSave={(v) => handleSave(r.projectId, "wall_total", v, r.crewId, r.wallEntryId)}
                        prefix=""
                        decimals={1}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      <EditableCell
                        value={r.baseHouse}
                        onSave={(v) => handleSave(r.projectId, "base_house", v, r.crewId)}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      <EditableCell
                        value={r.extras}
                        onSave={(v) => handleSave(r.projectId, "extras", v, r.crewId)}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap font-medium">{fmtCurrency(r.totalInvoice)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtYards(r.totalYards)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      {r.missingConcreteInvoices.length > 0 ? (
                        <div className="inline-flex flex-col items-end gap-0.5">
                          <span>{fmtCurrency(r.concreteCost)}</span>
                          <MissingConcreteInvoiceWarning
                            entries={r.missingConcreteInvoices}
                          />
                        </div>
                      ) : (
                        fmtCurrency(r.concreteCost)
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      {(otherCostRows[r.projectId]?.length ?? 0) > 1 ? (
                        <span
                          title="Multiple itemized costs exist — edit on Commission tab"
                          className="text-muted-foreground cursor-help border-b border-dashed border-muted-foreground"
                        >
                          {fmtCurrency(r.otherCosts)}
                        </span>
                      ) : (
                        <EditableCell
                          value={r.otherCosts}
                          onSave={(v) => handleSave(r.projectId, "other_costs", v, r.crewId)}
                        />
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtPct(r.otherPct)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">
                      <EditableCell
                        value={r.laborAllow}
                        onSave={(v) => handleSave(r.projectId, "labor_allow", v, r.crewId)}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtPct(r.laborPct)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(r.laborPerYd)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(r.cogs)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap font-medium">{fmtCurrency(r.gross)}</td>
                    <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtPct(r.grossPct)}</td>
                  </tr>
                ))}

                {/* Totals row */}
                <tr className="border-t-2 border-foreground/20 font-bold bg-muted/50">
                  <td colSpan={9} className="px-2 py-1.5 whitespace-nowrap">
                    Total - Crew {group.crewName}:
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.baseHouse)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.extras)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.totalInvoice)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtYards(group.totals.totalYards)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <span>{fmtCurrency(group.totals.concreteCost)}</span>
                      {group.rows.some(
                        (row) => row.missingConcreteInvoices.length > 0
                      ) && (
                        <MissingConcreteInvoiceWarning
                          compact
                          entries={group.rows.flatMap((row) =>
                            row.missingConcreteInvoices.map((entry) => ({
                              ...entry,
                              projectLabel: `${row.builder} / ${row.subdivision} / Lot ${row.lotNumber}`,
                            }))
                          )}
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.otherCosts)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.otherCosts / group.totals.totalInvoice) : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.laborAllow)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.laborAllow / group.totals.totalInvoice) : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {group.totals.totalYards > 0 ? fmtCurrency(group.totals.laborAllow / group.totals.totalYards) : "—"}
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.cogs)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">{fmtCurrency(group.totals.gross)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.gross / group.totals.totalInvoice) : "—"}
                  </td>
                </tr>

                {/* Percentages row */}
                <tr className="text-muted-foreground italic text-xs">
                  <td colSpan={9} className="px-2 py-1"></td>
                  <td colSpan={2} className="px-2 py-1"></td>
                  <td className="px-2 py-1 text-right">100%</td>
                  <td className="px-2 py-1 text-right">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.totalYards / group.totals.totalInvoice) : "—"}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.concreteCost / group.totals.totalInvoice) : "—"}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.otherCosts / group.totals.totalInvoice) : "—"}
                  </td>
                  <td className="px-2 py-1"></td>
                  <td className="px-2 py-1 text-right">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.laborAllow / group.totals.totalInvoice) : "—"}
                  </td>
                  <td colSpan={2} className="px-2 py-1"></td>
                  <td className="px-2 py-1 text-right">
                    {group.totals.totalInvoice > 0 ? fmtPct(group.totals.cogs / group.totals.totalInvoice) : "—"}
                  </td>
                  <td colSpan={2} className="px-2 py-1"></td>
                </tr>
              </tbody>
            </table>
            <CrewNotesBlock
              crewId={group.crewId}
              crewName={group.crewName}
              initialValue={notesByCrew[group.crewId] ?? ""}
              canManage={canManage}
              onSave={(notes) => saveNoteMutation.mutate({ crewId: group.crewId, notes })}
            />
            {canManage && (
              <PayrollReconciliationBlock
                crewName={group.crewName}
                record={reconByCrew[group.crewId]}
                laborAllowance={group.totals.laborAllow}
                carry={carryForward(reconData || [], group.crewId, month, year, group.totals.laborAllow)}
                onSave={(patch) => saveReconMutation.mutate({ crewId: group.crewId, laborAllow: group.totals.laborAllow, patch })}
                history={carryForwardHistory(reconData || [], group.crewId, month, year, group.totals.laborAllow)}
                onSaveHistoryNote={(m, y, note) => savePastNoteMutation.mutate({ crewId: group.crewId, m, y, note })}
              />
            )}
          </div>
          {gi < crewGroups.length - 1 && <div className="py-3" />}
        </div>
      ))}

      {/* Excluded projects section */}
      {(excludedProjects?.length ?? 0) > 0 && (
        <div className="mt-6 border border-border rounded-lg p-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">
            Excluded Projects ({excludedProjects!.length})
          </h3>
          <div className="space-y-2">
            {excludedProjects!.map((entry: any) => (
              <div
                key={entry.project_id}
                className="flex items-center justify-between text-sm py-1.5 px-3 rounded bg-muted/30 border border-border"
              >
                <span className="text-foreground">
                  {entry.crews?.name && (
                    <span className="font-medium text-muted-foreground">Crew {entry.crews.name} — </span>
                  )}
                  {entry.projects?.locations?.name && (
                    <span className="text-muted-foreground">{entry.projects.locations.name} — </span>
                  )}
                  Lot {entry.projects?.lot_number}
                  {entry.projects?.builders?.name && (
                    <span className="text-muted-foreground"> ({entry.projects.builders.code || entry.projects.builders.name})</span>
                  )}
                </span>
                <button
                  onClick={() => restoreMutation.mutate(entry.project_id)}
                  disabled={restoreMutation.isPending}
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors font-medium"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Restore
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <ProjectDetailsSheet
        projectId={selectedProjectId}
        isOpen={isProjectSheetOpen}
        onClose={() => {
          setIsProjectSheetOpen(false);
          setSelectedProjectId(null);
        }}
      />
    </div>
  );
}

// ── Crew Notes Block (per crew, per month) ──
function CrewNotesBlock({
  crewId,
  crewName,
  initialValue,
  canManage,
  onSave,
}: {
  crewId: string;
  crewName: string;
  initialValue: string;
  canManage: boolean;
  onSave: (notes: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  // Sync local state when the fetched value changes (e.g., after month switch)
  useEffect(() => {
    setValue(initialValue);
  }, [initialValue, crewId]);

  return (
    <div className="border-t border-border bg-muted/20 px-3 py-2">
      <div className="text-xs font-semibold text-muted-foreground mb-1">
        Notes — Crew {crewName}
      </div>
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (value !== initialValue) onSave(value);
        }}
        placeholder={canManage ? "Add notes for this crew this month…" : "No notes."}
        readOnly={!canManage}
        rows={2}
        className="text-xs resize-y bg-background"
      />
    </div>
  );
}
