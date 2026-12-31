import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { getUserFriendlyError } from "@/lib/errorHandler";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Plus, Trash2, ChevronDown, ChevronRight, AlertTriangle, DollarSign, Check } from "lucide-react";
import { useOrganization } from "@/hooks/useOrganization";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { invalidateOtherCostQueries, otherCostErrorMessage } from "@/lib/commissionOtherCosts";

// ────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────

interface ProjectPLTabProps {
  projectId: string | null;
  readOnly?: boolean;
}

interface StoneLineLite {
  supplier_name: string | null;
  invoice_number: string | null;
  invoice_amount: number | null;
  tons_billed: number | null;
  pl_category: "basement_garage" | "exterior" | null;
}

interface VendorEntry {
  pl_section: string | null;
  phase_type: string | null;
  phase_name: string | null;
  ready_mix_invoice_amount: number | null;
  stone_invoice_amount: number | null;
  pump_invoice_amount: number | null;
  inspection_amount: number | null;
  sub_will_invoice: boolean;
  sub_invoice_amount: number | null;
  crew_name: string | null;
  stone_lines: StoneLineLite[];
}




interface OtherCost {
  id: string;
  pl_section: string;
  description: string;
  amount: number;
  display_order: number;
}

interface MaterialsCost {
  id: string;
  pl_section: string;
  description: string;
  vendor: string | null;
  amount: number;
  display_order: number;
}


interface RevenueRow {
  id: string;
  section: string;
  sales_price: number | null;
  base_house: number | null;
  extras: number | null;
  notes: string | null;
  labor_override: number | null;
}


type Section = "footings_walls" | "interior_slab" | "exterior_slab";

const SECTION_LABELS: Record<Section, string> = {
  footings_walls: "Footings & Walls",
  interior_slab: "Interior Slabs",
  exterior_slab: "Exterior Slabs",
};

const SECTIONS: Section[] = ["footings_walls", "interior_slab", "exterior_slab"];

// ────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────

const fmt = (n: number | null | undefined): string =>
  n != null && n !== 0
    ? `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "—";

const fmtTotal = (n: number): string =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const pct = (profit: number, revenue: number): string =>
  revenue > 0 ? `${((profit / revenue) * 100).toFixed(1)}%` : "—";

const profitColor = (profit: number | null, hasRevenue: boolean): string => {
  if (!hasRevenue) return "text-muted-foreground";
  if (profit == null) return "text-muted-foreground";
  return profit >= 0 ? "text-green-500" : "text-destructive";
};

// ────────────────────────────────────────────────────────────────
// Component
// ────────────────────────────────────────────────────────────────

export function ProjectPLTab({ projectId, readOnly = false }: ProjectPLTabProps) {
  const { organizationId } = useOrganization();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // ── Vendor costs from schedule_entries via phases.pl_section ──
  const { data: vendorEntries = [] } = useQuery({
    queryKey: ["pl-vendor-costs", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          ready_mix_invoice_amount,
          stone_invoice_amount,
          pump_invoice_amount,
          inspection_amount,
          sub_will_invoice,
          sub_invoice_amount,
          phases(pl_section, phase_type, name),
          crews(name, is_subcontractor),
          stone_lines:schedule_entry_stone_lines(
            invoice_amount,
            invoice_number,
            tons_billed,
            pl_category,
            suppliers:stone_suppliers!supplier_id(name)
          )
        `)
        .eq("project_id", projectId)
        .eq("deleted", false)
        .eq("is_cancelled", false);
      if (error) throw error;
      return (data || []).map((d: any) => {
        const lines: StoneLineLite[] = (d.stone_lines ?? []).map((l: any) => ({
          supplier_name: l.suppliers?.name ?? null,
          invoice_number: l.invoice_number ?? null,
          invoice_amount: l.invoice_amount ?? null,
          tons_billed: l.tons_billed ?? null,
          pl_category: (l.pl_category as "basement_garage" | "exterior" | null) ?? null,
        }));
        return {
          pl_section: d.phases?.pl_section ?? null,
          phase_type: d.phases?.phase_type ?? null,
          phase_name: d.phases?.name ?? null,
          ready_mix_invoice_amount: d.ready_mix_invoice_amount,
          stone_invoice_amount: d.stone_invoice_amount,
          pump_invoice_amount: d.pump_invoice_amount,
          inspection_amount: d.inspection_amount,
          sub_will_invoice: !!d.sub_will_invoice && !!d.crews?.is_subcontractor,
          sub_invoice_amount: d.sub_invoice_amount,
          crew_name: d.crews?.name ?? null,
          stone_lines: lines,
        } as VendorEntry;
      });

    },
    enabled: !!projectId,
  });

  // Also fetch entries with no phase or phase with null pl_section for warning
  const { data: uncategorizedEntries = [] } = useQuery({
    queryKey: ["pl-uncategorized", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      // Entries with vendor amounts but phase has no pl_section or no phase
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          id,
          ready_mix_invoice_amount,
          stone_invoice_amount,
          pump_invoice_amount,
          inspection_amount,
          phase_id,
          phases(pl_section)
        `)
        .eq("project_id", projectId)
        .eq("deleted", false)
        .eq("is_cancelled", false);
      if (error) throw error;
      return (data || []).filter((e: any) => {
        const hasAmount =
          (e.ready_mix_invoice_amount && e.ready_mix_invoice_amount > 0) ||
          (e.stone_invoice_amount && e.stone_invoice_amount > 0) ||
          (e.pump_invoice_amount && e.pump_invoice_amount > 0) ||
          (e.inspection_amount && e.inspection_amount > 0);
        const noSection = !e.phases?.pl_section;
        return hasAmount && noSection;
      });
    },
    enabled: !!projectId,
  });

  // ── Schedule entry hours for labor ──
  const { data: scheduleEntries = [] } = useQuery({
    queryKey: ["pl-schedule-hours", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from("schedule_entries")
        .select(`
          id, crew_hours, crew_labor_cost_override, crew_id,
          phases(pl_section),
          crews(id, name)
        `)
        .eq("project_id", projectId)
        .eq("deleted", false)
        .eq("is_cancelled", false)
        .not("crew_hours", "is", null);
      if (error) throw error;
      return data || [];
    },
    enabled: !!projectId,
  });

  const { data: crewMemberRates = [] } = useQuery({
    queryKey: ["crew-member-rates", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      const { data: members, error } = await supabase
        .from("crew_members")
        .select("id, crew_id")
        .eq("organization_id", organizationId)
        .eq("is_active", true);
      if (error) throw error;
      const { data: rates, error: ratesError } = await supabase
        .from("crew_member_rates" as any)
        .select("crew_member_id, hourly_rate")
        .eq("organization_id", organizationId);
      if (ratesError) throw ratesError;
      const rateMap = new Map<string, number>(
        ((rates as any[]) ?? []).map((r) => [r.crew_member_id, Number(r.hourly_rate)])
      );
      return (members ?? [])
        .filter((m: any) => rateMap.has(m.id))
        .map((m: any) => ({ crew_id: m.crew_id, hourly_rate: rateMap.get(m.id) }));
    },
    enabled: !!organizationId,
  });


  // ── Other costs ──
  const { data: otherCosts = [] } = useQuery({
    queryKey: ["pl-other-costs", projectId, organizationId],
    queryFn: async () => {
      if (!projectId || !organizationId) return [];
      const { data, error } = await supabase
        .from("project_other_costs")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("project_id", projectId)
        .order("display_order")
        .order("created_at");
      if (error) throw error;
      return data as OtherCost[];
    },
    enabled: !!projectId && !!organizationId,
  });

  // ── Materials costs ──
  const { data: materialsCosts = [] } = useQuery({
    queryKey: ["pl-materials-costs", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from("project_materials_costs")
        .select("*")
        .eq("project_id", projectId)
        .order("display_order")
        .order("created_at");
      if (error) throw error;
      return data as MaterialsCost[];
    },
    enabled: !!projectId,
  });


  // ── Revenue ──
  const { data: revenueRows = [] } = useQuery({
    queryKey: ["pl-revenue", projectId],
    queryFn: async () => {
      if (!projectId) return [];
      const { data, error } = await supabase
        .from("project_pl_revenue")
        .select("*")
        .eq("project_id", projectId);
      if (error) throw error;
      return data as RevenueRow[];
    },
    enabled: !!projectId,
  });

  // ── Aggregate vendor costs per section ──
  // Stone is bucketed by pl_category (independent of phase), so each card pulls
  // from ALL entries on the project, filtered by category:
  //   - footings_walls → no stone on this card
  //   - interior_slab  → stone lines with pl_category = 'basement_garage'
  //   - exterior_slab  → stone lines with pl_category = 'exterior'
  const aggregateVendor = (section: Section) => {
    const matching = vendorEntries.filter((e) => {
      if (!e.pl_section) return false;
      return e.pl_section === section || e.pl_section === "both";
    });
    const concrete_footing = matching
      .filter((e) => e.phase_type === "footing")
      .reduce((s, e) => s + (e.ready_mix_invoice_amount || 0), 0);
    const concrete_wall = matching
      .filter((e) => e.phase_type === "wall")
      .reduce((s, e) => s + (e.ready_mix_invoice_amount || 0), 0);
    const concrete_slab = matching
      .filter((e) => e.phase_type === "slab")
      .reduce((s, e) => s + (e.ready_mix_invoice_amount || 0), 0);
    const concrete_other = matching
      .filter((e) => e.phase_type !== "footing" && e.phase_type !== "wall" && e.phase_type !== "slab")
      .reduce((s, e) => s + (e.ready_mix_invoice_amount || 0), 0);

    // Stone routing by category. F&W card gets no stone now.
    const wantedCategory: "basement_garage" | "exterior" | null =
      section === "interior_slab" ? "basement_garage" :
      section === "exterior_slab" ? "exterior" : null;
    const stoneDeliveries = wantedCategory == null ? [] : vendorEntries.flatMap((e) =>
      e.stone_lines
        .filter((l) => {
          // Lines without a category fall back to phase-based bucketing for back-compat
          const cat = l.pl_category ?? (
            e.pl_section === "interior_slab" || e.phase_type === "slab" ||
            (e.phase_name ?? "").toLowerCase().includes("slab")
              ? "basement_garage"
              : "exterior"
          );
          return cat === wantedCategory && ((l.invoice_amount || 0) > 0 || (l.tons_billed || 0) > 0);
        })
        .map((l) => ({
          supplier_name: l.supplier_name,
          invoice_number: l.invoice_number,
          invoice_amount: l.invoice_amount,
          tons_billed: l.tons_billed,
          phase_name: e.phase_name,
          pl_category: l.pl_category ?? null,
        }))
    );
    const stoneTotal = stoneDeliveries.reduce((s, d) => s + (d.invoice_amount || 0), 0);
    return {
      concrete: matching.reduce((s, e) => s + (e.ready_mix_invoice_amount || 0), 0),
      concrete_footing,
      concrete_wall,
      concrete_slab,
      concrete_other,
      stone: stoneTotal,
      stoneDeliveries,
      pump: matching.reduce((s, e) => s + (e.pump_invoice_amount || 0), 0),
      inspection: matching.reduce((s, e) => s + (e.inspection_amount || 0), 0),
      sub: matching
        .filter((e) => e.sub_will_invoice)
        .reduce((s, e) => s + (e.sub_invoice_amount || 0), 0),
    };
  };


  // ── Aggregate labor per section from schedule entry hours ──
  const getCrewRate = (crewId: string | null) => {
    if (!crewId) return 0;
    return crewMemberRates
      .filter((m: any) => m.crew_id === crewId)
      .reduce((sum: number, m: any) => sum + (m.hourly_rate ?? 0), 0);
  };

  const aggregateLabor = (section: Section) => {
    return scheduleEntries
      .filter((e: any) => {
        const s = e.phases?.pl_section;
        return s === section || s === "both";
      })
      .reduce((sum: number, e: any) => {
        if (e.crew_labor_cost_override != null) {
          return sum + e.crew_labor_cost_override;
        }
        return sum + (e.crew_hours ?? 0) * getCrewRate(e.crew_id);
      }, 0);
  };

  const getLaborHoursSummary = (section: string) => {
    const sectionEntries = scheduleEntries.filter((e: any) => {
      const s = e.phases?.pl_section;
      return s === section || s === "both";
    });
    const totalHours = sectionEntries.reduce((s: number, e: any) => s + (e.crew_hours ?? 0), 0);
    const count = sectionEntries.length;
    return { totalHours, count };
  };

  const buildSection = (section: Section) => {
    const vendor = aggregateVendor(section);
    const calculatedLabor = aggregateLabor(section);
    const sectionOther = otherCosts.filter((c) => c.pl_section === section);
    const otherTotal = sectionOther.reduce((s, c) => s + (c.amount || 0), 0);
    const sectionMaterials = materialsCosts.filter((c) => c.pl_section === section);
    const materialsTotal = sectionMaterials.reduce((s, c) => s + (c.amount || 0), 0);
    const rev = revenueRows.find((r) => r.section === section);
    // Legacy override on schedule entries (kept as fallback for older data)
    const legacyOverrideEntry = scheduleEntries.find((e: any) => {
      const s = e.phases?.pl_section;
      return (s === section || s === "both") && e.crew_labor_cost_override != null;
    });
    const legacyOverride = legacyOverrideEntry?.crew_labor_cost_override ?? null;
    const revOverride = rev?.labor_override ?? null;
    const effectiveOverride = revOverride ?? legacyOverride;
    const labor = effectiveOverride ?? calculatedLabor;
    const totalCosts = vendor.concrete + vendor.stone + vendor.inspection + vendor.sub + labor + otherTotal + materialsTotal;
    const salesPrice = rev?.sales_price ?? null;
    const grossProfit = salesPrice != null ? salesPrice - totalCosts : null;
    return { vendor, labor, calculatedLabor, effectiveOverride, sectionOther, otherTotal, sectionMaterials, materialsTotal, totalCosts, salesPrice, grossProfit, rev };
  };


  const sectionData: Record<Section, ReturnType<typeof buildSection>> = {
    footings_walls: buildSection("footings_walls"),
    interior_slab: buildSection("interior_slab"),
    exterior_slab: buildSection("exterior_slab"),
  };

  const combinedSales = SECTIONS.reduce((s, sec) => s + (sectionData[sec].salesPrice ?? 0), 0);
  const combinedCosts = SECTIONS.reduce((s, sec) => s + sectionData[sec].totalCosts, 0);
  const combinedProfit = combinedSales - combinedCosts;
  const hasCombinedRevenue = SECTIONS.some((sec) => (sectionData[sec].salesPrice ?? 0) > 0);

  return (
    <div className="space-y-4">
      {/* Warning banner */}
      {uncategorizedEntries.length > 0 && (
        <button
          onClick={() => navigate("/settings")}
          className="w-full flex items-center gap-2 px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-600 dark:text-yellow-400 text-sm text-left hover:bg-yellow-500/20 transition-colors"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>
            ⚠ Some costs could not be categorized because their phases have no P&L section assigned.
            Go to Settings → Phases to fix this.
          </span>
        </button>
      )}

      {/* Section Cards */}
      {SECTIONS.map((section) => {
        const data = sectionData[section];
        const { totalHours, count } = getLaborHoursSummary(section);
        return (
          <SectionCard
            key={section}
            section={section}
            data={data}
            projectId={projectId}
            organizationId={organizationId}
            readOnly={readOnly}
            queryClient={queryClient}
            laborHours={totalHours}
            laborEntryCount={count}
            hasOverride={data.effectiveOverride != null}
            overrideValue={data.effectiveOverride}
            scheduleEntries={scheduleEntries}
            crewMemberRates={crewMemberRates}
          />
        );
      })}



      {/* Overall Totals */}
      <div className="bg-card border border-border rounded-lg p-4 space-y-2">
        <h3 className="font-semibold text-foreground text-sm">Overall Totals</h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <span className="text-muted-foreground">Combined Sales Price</span>
          <span className="text-right font-medium text-foreground">{hasCombinedRevenue ? fmtTotal(combinedSales) : "—"}</span>
          <span className="text-muted-foreground">Combined Total Costs</span>
          <span className="text-right font-medium text-foreground">{fmtTotal(combinedCosts)}</span>
          <span className="text-muted-foreground">Combined Gross Profit</span>
          <span className={cn("text-right font-bold", profitColor(combinedProfit, hasCombinedRevenue))}>
            {hasCombinedRevenue ? fmtTotal(combinedProfit) : "—"}
          </span>
          <span className="text-muted-foreground">Margin</span>
          <span className={cn("text-right font-bold", profitColor(combinedProfit, hasCombinedRevenue))}>
            {pct(combinedProfit, combinedSales)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Section Card
// ────────────────────────────────────────────────────────────────

interface StoneDelivery {
  supplier_name: string | null;
  invoice_number: string | null;
  invoice_amount: number | null;
  tons_billed: number | null;
  phase_name: string | null;
  pl_category: "basement_garage" | "exterior" | null;
}

interface SectionData {
  vendor: {
    concrete: number;
    concrete_footing: number;
    concrete_wall: number;
    concrete_slab: number;
    concrete_other: number;
    stone: number;
    stoneDeliveries: StoneDelivery[];
    pump: number;
    inspection: number;
    sub: number;
  };
  labor: number;
  calculatedLabor: number;
  effectiveOverride: number | null;

  sectionOther: OtherCost[];
  otherTotal: number;
  sectionMaterials: MaterialsCost[];
  materialsTotal: number;
  totalCosts: number;
  salesPrice: number | null;
  grossProfit: number | null;
  rev: RevenueRow | undefined;
}


interface SectionCardProps {
  section: Section;
  data: SectionData;
  projectId: string | null;
  organizationId: string | null;
  readOnly: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
  laborHours: number;
  laborEntryCount: number;
  hasOverride: boolean;
  overrideValue: number | null;
  scheduleEntries: any[];
  crewMemberRates: any[];
}

function SectionCard({
  section,
  data,
  projectId,
  organizationId,
  readOnly,
  queryClient,
  laborHours,
  laborEntryCount,
  hasOverride,
  overrideValue,
  scheduleEntries,
  crewMemberRates,
}: SectionCardProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <CollapsibleTrigger className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50">
          <h3 className="font-semibold text-foreground text-sm">{SECTION_LABELS[section]}</h3>
          {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 pb-4 space-y-3">
            {/* Revenue */}
            <SalesPriceRow
              section={section}
              projectId={projectId}
              organizationId={organizationId}
              initialValue={data.salesPrice}
              revenueId={data.rev?.id}
              readOnly={readOnly}
              queryClient={queryClient}
              rev={data.rev}
            />

            {/* Vendor Costs */}
            <div className="space-y-1">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Costs</h4>
              {section === "footings_walls" ? (
                <>
                  <CostLine label="Footing Concrete" amount={data.vendor.concrete_footing} />
                  <CostLine label="Wall Concrete" amount={data.vendor.concrete_wall} />
                  {data.vendor.concrete_other > 0 && (
                    <CostLine label="Other F&W Concrete" amount={data.vendor.concrete_other} />
                  )}
                </>
              ) : (
                <>
                  {data.vendor.concrete_slab > 0 && (
                    <CostLine label="Slab Pour — Concrete" amount={data.vendor.concrete_slab} />
                  )}
                  {data.vendor.concrete_other > 0 && (
                    <CostLine label="Other Slab Concrete" amount={data.vendor.concrete_other} />
                  )}
                  {data.vendor.concrete_slab === 0 && data.vendor.concrete_other === 0 && data.vendor.concrete > 0 && (
                    <CostLine label="Concrete" amount={data.vendor.concrete} />
                  )}
                </>
              )}
              {data.vendor.stone > 0 && section !== "footings_walls" && (
                <StoneCostLine
                  label={section === "interior_slab" ? "Interior Slab Stone" : "Exterior Slab Stone"}
                  amount={data.vendor.stone}
                  deliveries={data.vendor.stoneDeliveries}
                />
              )}
              
              {data.vendor.inspection > 0 && <CostLine label="Inspection" amount={data.vendor.inspection} />}
              {data.vendor.sub > 0 && <CostLine label="Sub Labor" amount={data.vendor.sub} />}

              {/* Labor */}
              <div className="flex items-start justify-between py-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Labor</span>
                  {laborEntryCount > 0 && (
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {laborHours.toFixed(1)} hrs across {laborEntryCount} entries
                    </div>
                  )}
                  {(() => {
                    const sectionEntries = scheduleEntries.filter((e: any) => {
                      const s = e.phases?.pl_section;
                      return s === section || s === "both";
                    });
                    const crewMap = new Map<string, { name: string; rate: number }>();
                    sectionEntries.forEach((e: any) => {
                      if (e.crew_id && e.crews?.name && !crewMap.has(e.crew_id)) {
                        const rate = crewMemberRates
                          .filter((m: any) => m.crew_id === e.crew_id)
                          .reduce((sum: number, m: any) => sum + (m.hourly_rate ?? 0), 0);
                        if (rate > 0) {
                          crewMap.set(e.crew_id, { name: e.crews.name, rate });
                        }
                      }
                    });
                    if (crewMap.size === 0) return null;
                    return Array.from(crewMap.values()).map((c, i) => (
                      <div key={i} className="text-xs text-muted-foreground">
                        @ ${c.rate.toFixed(2)}/hr ({c.name})
                      </div>
                    ));
                  })()}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-2">
                    {hasOverride && (
                      <span className="text-xs text-muted-foreground line-through">
                        {fmtTotal(data.calculatedLabor)}
                      </span>
                    )}
                    {readOnly ? (
                      <span className={data.labor > 0 ? "text-foreground" : "text-muted-foreground"}>
                        {fmt(data.labor)}
                      </span>
                    ) : (
                      <div className="relative w-32">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue={data.labor ? data.labor.toFixed(2) : ""}
                          key={`${section}-${hasOverride}-${overrideValue}-${data.calculatedLabor}`}
                          onBlur={async (e) => {
                            if (!projectId || !organizationId) return;
                            const raw = e.target.value;
                            const val = raw === "" ? null : parseFloat(raw);
                            if (val !== null && isNaN(val)) return;
                            // Clear any legacy per-entry overrides for this section
                            const sectionIds = scheduleEntries
                              .filter((se: any) => {
                                const s = se.phases?.pl_section;
                                return s === section || s === "both";
                              })
                              .map((se: any) => se.id);
                            if (sectionIds.length > 0) {
                              await supabase
                                .from("schedule_entries")
                                .update({ crew_labor_cost_override: null } as any)
                                .in("id", sectionIds);
                            }
                            const { error } = await supabase
                              .from("project_pl_revenue")
                              .upsert({
                                ...(data.rev?.id ? { id: data.rev.id } : {}),
                                organization_id: organizationId,
                                project_id: projectId,
                                section,
                                labor_override: val,
                                updated_at: new Date().toISOString(),
                              } as any, { onConflict: "project_id,section" });
                            if (error) {
                              toast.error(getUserFriendlyError(error));
                              return;
                            }
                            // Mirror F&W labor into project_commissions.override_amount so
                            // the Commission Report and Commission tab stay in sync.
                            if (section === "footings_walls") {
                              const { data: existingComm } = await supabase
                                .from("project_commissions")
                                .select("id")
                                .eq("project_id", projectId)
                                .limit(1)
                                .maybeSingle();
                              if (existingComm?.id) {
                                await supabase
                                  .from("project_commissions")
                                  .update({ override_amount: val, updated_at: new Date().toISOString() } as any)
                                  .eq("id", existingComm.id);
                              } else {
                                // Anchor to the crew from the latest wall entry for this project
                                const wallEntry = scheduleEntries
                                  .filter((se: any) => se.phases?.phase_type === "wall" && se.crew_id)
                                  .sort((a: any, b: any) =>
                                    (b.scheduled_date ?? "").localeCompare(a.scheduled_date ?? "")
                                  )[0];
                                const anchorCrewId = wallEntry?.crew_id;
                                if (anchorCrewId && val != null) {
                                  await supabase.from("project_commissions").upsert(
                                    {
                                      organization_id: organizationId,
                                      project_id: projectId,
                                      crew_id: anchorCrewId,
                                      override_amount: val,
                                      calc_method: "per_cy" as any,
                                      updated_at: new Date().toISOString(),
                                    } as any,
                                    { onConflict: "project_id,crew_id" }
                                  );
                                }
                              }
                            }
                            queryClient.invalidateQueries({ queryKey: ["pl-revenue", projectId] });
                            queryClient.invalidateQueries({ queryKey: ["pl-schedule-hours", projectId] });
                            queryClient.invalidateQueries({ queryKey: ["commission-saved", projectId] });
                            queryClient.invalidateQueries({ queryKey: ["commission-report-commissions"] });
                            queryClient.invalidateQueries({ queryKey: ["commission-report-revenue"] });
                          }}
                          className="h-7 text-sm pl-5 pr-2 text-right w-32 border border-input rounded-md bg-background"
                        />
                      </div>
                    )}
                  </div>
                  {hasOverride && !readOnly && (
                    <button
                      className="text-xs text-muted-foreground hover:text-foreground underline"
                      onClick={async () => {
                        if (!projectId || !organizationId) return;
                        const sectionIds = scheduleEntries
                          .filter((se: any) => {
                            const s = se.phases?.pl_section;
                            return s === section || s === "both";
                          })
                          .map((se: any) => se.id);
                        if (sectionIds.length > 0) {
                          await supabase
                            .from("schedule_entries")
                            .update({ crew_labor_cost_override: null } as any)
                            .in("id", sectionIds);
                        }
                        if (data.rev?.id) {
                          await supabase
                            .from("project_pl_revenue")
                            .update({ labor_override: null } as any)
                            .eq("id", data.rev.id);
                        }
                        if (section === "footings_walls") {
                          const { data: existingComm } = await supabase
                            .from("project_commissions")
                            .select("id")
                            .eq("project_id", projectId)
                            .limit(1)
                            .maybeSingle();
                          if (existingComm?.id) {
                            await supabase
                              .from("project_commissions")
                              .update({ override_amount: null, updated_at: new Date().toISOString() } as any)
                              .eq("id", existingComm.id);
                          }
                        }
                        queryClient.invalidateQueries({ queryKey: ["pl-revenue", projectId] });
                        queryClient.invalidateQueries({ queryKey: ["pl-schedule-hours", projectId] });
                        queryClient.invalidateQueries({ queryKey: ["commission-saved", projectId] });
                        queryClient.invalidateQueries({ queryKey: ["commission-report-commissions"] });
                      }}
                    >
                      Reset to calculated
                    </button>
                  )}
                </div>

              </div>
            </div>

            {/* Materials */}
            <MaterialsCostsSection
              section={section}
              projectId={projectId}
              organizationId={organizationId}
              costs={data.sectionMaterials}
              readOnly={readOnly}
              queryClient={queryClient}
            />

            {/* Other Costs */}
            <OtherCostsSection
              section={section}
              projectId={projectId}
              organizationId={organizationId}
              costs={data.sectionOther}
              readOnly={readOnly}
              queryClient={queryClient}
            />


            {/* Totals */}
            <div className="border-t border-border pt-2 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Costs</span>
                <span className="font-medium text-foreground">{fmtTotal(data.totalCosts)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Gross Profit</span>
                <span className={cn("font-bold", profitColor(data.grossProfit, data.salesPrice != null && data.salesPrice > 0))}>
                  {data.grossProfit != null ? fmtTotal(data.grossProfit) : "—"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Margin</span>
                <span className={cn("font-bold", profitColor(data.grossProfit, data.salesPrice != null && data.salesPrice > 0))}>
                  {data.salesPrice && data.salesPrice > 0 ? pct(data.grossProfit ?? 0, data.salesPrice) : "—"}
                </span>
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

// ────────────────────────────────────────────────────────────────
// Cost Line
// ────────────────────────────────────────────────────────────────

function CostLine({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={amount > 0 ? "text-foreground" : "text-muted-foreground"}>{fmt(amount)}</span>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Sales Price Row (editable)
// ────────────────────────────────────────────────────────────────

function SalesPriceRow({
  section,
  projectId,
  organizationId,
  initialValue,
  revenueId,
  readOnly,
  queryClient,
  rev,
}: {
  section: Section;
  projectId: string | null;
  organizationId: string | null;
  initialValue: number | null;
  revenueId: string | undefined;
  readOnly: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
  rev: RevenueRow | undefined;
}) {
  const [baseHouse, setBaseHouse] = useState("");
  const [extras, setExtras] = useState("");
  const [status, setStatus] = useState<"idle" | "unsaved" | "saved">("idle");

  useEffect(() => {
    setBaseHouse((rev?.base_house ?? rev?.sales_price)?.toString() ?? "");
    setExtras(rev?.extras?.toString() ?? "");
    setStatus("idle");
  }, [rev]);

  const baseNum = parseFloat(baseHouse) || 0;
  const extrasNum = parseFloat(extras) || 0;
  const totalInvoice = baseNum + extrasNum;

  const handleSave = async () => {
    if (!projectId || !organizationId) return;
    const bh = parseFloat(baseHouse) || null;
    const ex = parseFloat(extras) || null;
    const sp = (bh ?? 0) + (ex ?? 0);

    try {
      const { error } = await supabase
        .from("project_pl_revenue")
        .upsert({
          ...(revenueId ? { id: revenueId } : {}),
          organization_id: organizationId,
          project_id: projectId,
          section,
          base_house: bh,
          extras: ex,
          sales_price: sp > 0 ? sp : null,
          updated_at: new Date().toISOString(),
        } as any, { onConflict: "project_id,section" });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["pl-revenue", projectId] });
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (e: any) {
      toast.error(getUserFriendlyError(e));
      setStatus("unsaved");
    }
  };

  if (readOnly) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Base House</span>
          <span className="text-foreground">{rev?.base_house != null ? fmtTotal(rev.base_house) : "—"}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Extras</span>
          <span className="text-foreground">{rev?.extras != null ? fmtTotal(rev.extras) : "—"}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total Invoice</span>
          <span className="font-semibold text-foreground">{initialValue != null ? fmtTotal(initialValue) : "—"}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground w-24">Base House</span>
        <div className="relative w-32">
          <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <Input
            type="number"
            step="0.01"
            min="0"
            value={baseHouse}
            onChange={(e) => { setBaseHouse(e.target.value); setStatus("unsaved"); }}
            onBlur={handleSave}
            className="h-8 text-sm pl-6"
            placeholder="0.00"
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground w-24">Extras</span>
        <div className="relative w-32">
          <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <Input
            type="number"
            step="0.01"
            min="0"
            value={extras}
            onChange={(e) => { setExtras(e.target.value); setStatus("unsaved"); }}
            onBlur={handleSave}
            className="h-8 text-sm pl-6"
            placeholder="0.00"
          />
        </div>
        {status === "unsaved" && (
          <span className="text-xs text-yellow-500">Unsaved</span>
        )}
        {status === "saved" && (
          <span className="text-xs text-green-500 flex items-center gap-0.5">
            <Check className="w-3 h-3" /> Saved
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground w-24">Total Invoice</span>
        <span className="text-sm font-semibold text-foreground">
          {totalInvoice > 0 ? fmtTotal(totalInvoice) : "—"}
        </span>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Other Costs Section
// ────────────────────────────────────────────────────────────────

function OtherCostsSection({
  section,
  projectId,
  organizationId,
  costs,
  readOnly,
  queryClient,
}: {
  section: Section;
  projectId: string | null;
  organizationId: string | null;
  costs: OtherCost[];
  readOnly: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const invalidate = () => invalidateOtherCostQueries(queryClient, projectId);

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!projectId || !organizationId) throw new Error("Missing context");
      const { error } = await supabase.from("project_other_costs").insert({
        organization_id: organizationId,
        project_id: projectId,
        pl_section: section,
        description: "New cost",
        amount: 0,
        display_order: costs.length,
      } as any);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(otherCostErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_other_costs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Cost removed");
    },
    onError: (e: Error) => toast.error(getUserFriendlyError(e)),
  });

  const updateCost = async (id: string, updates: Partial<OtherCost>) => {
    const { error } = await supabase
      .from("project_other_costs")
      .update(updates as any)
      .eq("id", id);
    if (error) {
      toast.error(otherCostErrorMessage(error));
    } else {
      invalidate();
    }
  };

  return (
    <div className="space-y-1">
      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Other Costs</h4>
      {costs.map((cost) => (
        <OtherCostRow
          key={cost.id}
          cost={cost}
          readOnly={readOnly}
          onUpdate={updateCost}
          onDelete={() => deleteMutation.mutate(cost.id)}
        />
      ))}
      {costs.length === 0 && (
        <p className="text-xs text-muted-foreground">No other costs.</p>
      )}
      {!readOnly && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => addMutation.mutate()}
          disabled={addMutation.isPending}
          className="text-muted-foreground"
        >
          <Plus className="w-3 h-3 mr-1" />
          Add Cost
        </Button>
      )}
    </div>
  );
}

function OtherCostRow({
  cost,
  readOnly,
  onUpdate,
  onDelete,
}: {
  cost: OtherCost;
  readOnly: boolean;
  onUpdate: (id: string, updates: Partial<OtherCost>) => void;
  onDelete: () => void;
}) {
  const [desc, setDesc] = useState(cost.description);
  const [amount, setAmount] = useState(cost.amount?.toString() ?? "0");

  useEffect(() => {
    setDesc(cost.description);
    setAmount(cost.amount?.toString() ?? "0");
  }, [cost]);

  return (
    <div className="flex items-center gap-2">
      {readOnly ? (
        <>
          <span className="flex-1 text-sm text-muted-foreground">{cost.description}</span>
          <span className="text-sm text-foreground">{fmt(cost.amount)}</span>
        </>
      ) : (
        <>
          <Input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={() => {
              if (desc !== cost.description) onUpdate(cost.id, { description: desc });
            }}
            className="flex-1 h-7 text-sm"
            placeholder="Description"
          />
          <div className="relative w-24">
            <DollarSign className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => {
                const n = parseFloat(amount) || 0;
                if (n !== cost.amount) onUpdate(cost.id, { amount: n });
              }}
              className="h-7 text-sm pl-5"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Stone Cost Line (expandable)
// ────────────────────────────────────────────────────────────────

function StoneCostLine({
  label,
  amount,
  deliveries,
}: {
  label: string;
  amount: number;
  deliveries: StoneDelivery[];
}) {
  const [open, setOpen] = useState(false);
  const hasDetails = deliveries.length > 0;
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-sm items-center">
        {hasDetails ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span>{label}</span>
            <span className="text-xs opacity-70">({deliveries.length})</span>
          </button>
        ) : (
          <span className="text-muted-foreground">{label}</span>
        )}
        <span className={amount > 0 ? "text-foreground" : "text-muted-foreground"}>{fmt(amount)}</span>
      </div>
      {open && hasDetails && (
        <div className="pl-5 space-y-0.5 border-l border-border ml-1">
          {deliveries.map((d, i) => (
            <div key={i} className="flex justify-between text-xs text-muted-foreground">
              <span className="truncate">
                {d.supplier_name ?? "—"}
                {d.tons_billed != null && d.tons_billed > 0 ? ` · ${d.tons_billed} tons` : ""}
                {d.invoice_number ? ` · inv ${d.invoice_number}` : ""}
                {d.phase_name ? ` · ${d.phase_name}` : ""}
              </span>
              <span>{fmt(d.invoice_amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────
// Materials Costs Section
// ────────────────────────────────────────────────────────────────

function MaterialsCostsSection({
  section,
  projectId,
  organizationId,
  costs,
  readOnly,
  queryClient,
}: {
  section: Section;
  projectId: string | null;
  organizationId: string | null;
  costs: MaterialsCost[];
  readOnly: boolean;
  queryClient: ReturnType<typeof useQueryClient>;
}) {
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["pl-materials-costs", projectId] });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!projectId || !organizationId) throw new Error("Missing context");
      const { error } = await supabase.from("project_materials_costs").insert({
        organization_id: organizationId,
        project_id: projectId,
        pl_section: section,
        description: "New material",
        vendor: null,
        amount: 0,
        display_order: costs.length,
      } as any);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(getUserFriendlyError(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_materials_costs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Material removed");
    },
    onError: (e: Error) => toast.error(getUserFriendlyError(e)),
  });

  const updateCost = async (id: string, updates: Partial<MaterialsCost>) => {
    const { error } = await supabase
      .from("project_materials_costs")
      .update(updates as any)
      .eq("id", id);
    if (error) {
      toast.error(getUserFriendlyError(error));
    } else {
      invalidate();
    }
  };

  return (
    <div className="space-y-1">
      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Materials</h4>
      {costs.map((cost) => (
        <MaterialsCostRow
          key={cost.id}
          cost={cost}
          readOnly={readOnly}
          onUpdate={updateCost}
          onDelete={() => deleteMutation.mutate(cost.id)}
        />
      ))}
      {costs.length === 0 && (
        <p className="text-xs text-muted-foreground">No materials.</p>
      )}
      {!readOnly && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => addMutation.mutate()}
          disabled={addMutation.isPending}
          className="text-muted-foreground"
        >
          <Plus className="w-3 h-3 mr-1" />
          Add Material
        </Button>
      )}
    </div>
  );
}

function MaterialsCostRow({
  cost,
  readOnly,
  onUpdate,
  onDelete,
}: {
  cost: MaterialsCost;
  readOnly: boolean;
  onUpdate: (id: string, updates: Partial<MaterialsCost>) => void;
  onDelete: () => void;
}) {
  const [desc, setDesc] = useState(cost.description);
  const [vendor, setVendor] = useState(cost.vendor ?? "");
  const [amount, setAmount] = useState(cost.amount?.toString() ?? "0");

  useEffect(() => {
    setDesc(cost.description);
    setVendor(cost.vendor ?? "");
    setAmount(cost.amount?.toString() ?? "0");
  }, [cost]);

  return (
    <div className="flex items-center gap-2">
      {readOnly ? (
        <>
          <span className="flex-1 text-sm text-muted-foreground">
            {cost.description}
            {cost.vendor ? <span className="text-xs ml-2 opacity-70">({cost.vendor})</span> : null}
          </span>
          <span className="text-sm text-foreground">{fmt(cost.amount)}</span>
        </>
      ) : (
        <>
          <Input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={() => {
              if (desc !== cost.description) onUpdate(cost.id, { description: desc });
            }}
            className="flex-1 h-7 text-sm"
            placeholder="Description"
          />
          <Input
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            onBlur={() => {
              const v = vendor.trim() || null;
              if (v !== (cost.vendor ?? null)) onUpdate(cost.id, { vendor: v });
            }}
            className="w-32 h-7 text-sm"
            placeholder="Vendor"
          />
          <div className="relative w-24">
            <DollarSign className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => {
                const n = parseFloat(amount) || 0;
                if (n !== cost.amount) onUpdate(cost.id, { amount: n });
              }}
              className="h-7 text-sm pl-5"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </>
      )}
    </div>
  );
}

