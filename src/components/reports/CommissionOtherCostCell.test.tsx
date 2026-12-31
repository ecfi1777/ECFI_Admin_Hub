import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { CommissionOtherCostCell } from "./CommissionOtherCostCell";
import { supabase } from "@/integrations/supabase/client";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function mount() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
    <CommissionOtherCostCell organizationId="org" projectId="project" value={11000} />
  </QueryClientProvider>);
}

describe("single Other amount editing", () => {
  beforeEach(() => { vi.mocked(supabase.rpc).mockReset(); });

  it("blocks another edit during a pending save", async () => {
    let finish: (result: any) => void;
    vi.mocked(supabase.rpc).mockImplementation(() => new Promise((resolve) => { finish = resolve; }) as any);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Edit Other cost amount" }));
    const input = screen.getByRole("spinbutton", { name: "Other cost amount" });
    fireEvent.change(input, { target: { value: "12000" } });
    fireEvent.blur(input);
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit Other cost amount" })).toBeDisabled());
    finish({ data: "cost", error: null });
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit Other cost amount" })).toBeEnabled());
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
  });

  it("keeps the saved amount visible if the replacement fails", async () => {
    vi.mocked(supabase.rpc).mockResolvedValue({ data: null, error: { code: "42501" } } as any);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Edit Other cost amount" }));
    const input = screen.getByRole("spinbutton", { name: "Other cost amount" });
    fireEvent.change(input, { target: { value: "12000" } });
    fireEvent.blur(input);
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit Other cost amount" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Edit Other cost amount" })).toHaveTextContent("$11,000.00");
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalledTimes(1));
  });
});