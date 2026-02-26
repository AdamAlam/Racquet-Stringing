import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockEq = vi.fn().mockResolvedValue({ error: null });
const mockUpdate = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({ update: mockUpdate }));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ from: mockFrom }),
}));

// Replace Radix Select with a native <select>
vi.mock("@/components/ui/select", () => ({
  Select: ({
    children,
    onValueChange,
    value,
    disabled,
  }: {
    children: React.ReactNode;
    onValueChange?: (v: string) => void;
    value?: string;
    disabled?: boolean;
  }) => (
    <select
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => onValueChange?.(e.target.value)}
      data-testid="status-select"
    >
      {children}
    </select>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectValue: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));

// ---------------------------------------------------------------------------
// Import after mocks
// ---------------------------------------------------------------------------

import { AdminRequestsTable } from "@/components/admin-requests-table";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BASE_REQUEST = {
  id: "uuid-1",
  created_at: "2026-02-15T10:00:00Z",
  customer_name: "Jane Smith",
  customer_email: "jane@example.com",
  customer_phone: "5551234567",
  expected_date: "2026-03-15",
  notes: null,
  status: "pending" as const,
  racquets: [
    {
      racquet: "Babolat Pure Drive",
      bring_own_string: false,
      hybrid: false,
      string_name: "Solinco Hyper-G 16",
      mains_tension: 52,
      crosses_tension: 50,
      stenciling: false,
    },
  ],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("AdminRequestsTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("empty state", () => {
    it("shows a message when there are no requests", () => {
      render(<AdminRequestsTable initialRequests={[]} />);
      expect(screen.getByText(/No stringing requests yet/i)).toBeInTheDocument();
    });
  });

  describe("rendering requests", () => {
    it("renders the customer name", () => {
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);
      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    });

    it("renders customer email and phone", () => {
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);
      expect(screen.getByText("jane@example.com")).toBeInTheDocument();
      expect(screen.getByText("5551234567")).toBeInTheDocument();
    });

    it("renders the racquet name", () => {
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);
      expect(screen.getByText("Babolat Pure Drive")).toBeInTheDocument();
    });

    it("renders the string name for a standard request", () => {
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);
      expect(screen.getByText("Solinco Hyper-G 16")).toBeInTheDocument();
    });

    it("renders stenciling note when stenciling is true", () => {
      const req = {
        ...BASE_REQUEST,
        racquets: [{ ...BASE_REQUEST.racquets[0], stenciling: true }],
      };
      render(<AdminRequestsTable initialRequests={[req]} />);
      expect(screen.getByText(/\+ stenciling/i)).toBeInTheDocument();
    });

    it("renders BYO string label in amber text", () => {
      const req = {
        ...BASE_REQUEST,
        racquets: [
          {
            ...BASE_REQUEST.racquets[0],
            bring_own_string: true,
            string_name: undefined,
          },
        ],
      };
      render(<AdminRequestsTable initialRequests={[req]} />);
      expect(screen.getByText("BYO string")).toBeInTheDocument();
    });

    it("renders hybrid mains and crosses strings", () => {
      const req = {
        ...BASE_REQUEST,
        racquets: [
          {
            ...BASE_REQUEST.racquets[0],
            hybrid: true,
            string_name: undefined,
            mains_string: "Luxilon ALU Power 16L",
            crosses_string: "Wilson NXT 16",
          },
        ],
      };
      render(<AdminRequestsTable initialRequests={[req]} />);
      expect(screen.getByText("Hybrid")).toBeInTheDocument();
      expect(screen.getByText("M: Luxilon ALU Power 16L")).toBeInTheDocument();
      expect(screen.getByText("X: Wilson NXT 16")).toBeInTheDocument();
    });

    it("numbers racquets when there are multiple", () => {
      const req = {
        ...BASE_REQUEST,
        racquets: [
          BASE_REQUEST.racquets[0],
          { ...BASE_REQUEST.racquets[0], racquet: "Head Speed Pro" },
        ],
      };
      render(<AdminRequestsTable initialRequests={[req]} />);
      expect(screen.getByText("#1")).toBeInTheDocument();
      expect(screen.getByText("#2")).toBeInTheDocument();
    });

    it("renders the status select with the current status", () => {
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);
      const select = screen.getByTestId("status-select") as HTMLSelectElement;
      expect(select.value).toBe("pending");
    });

    it("renders multiple requests as separate rows", () => {
      const requests = [
        BASE_REQUEST,
        { ...BASE_REQUEST, id: "uuid-2", customer_name: "John Doe" },
      ];
      render(<AdminRequestsTable initialRequests={requests} />);
      expect(screen.getByText("Jane Smith")).toBeInTheDocument();
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });
  });

  describe("status updates", () => {
    it("calls Supabase update when status is changed", async () => {
      const user = userEvent.setup();
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);

      await user.selectOptions(screen.getByTestId("status-select"), "completed");

      await waitFor(() => {
        expect(mockFrom).toHaveBeenCalledWith("stringing_requests");
        expect(mockUpdate).toHaveBeenCalledWith({ status: "completed" });
        expect(mockEq).toHaveBeenCalledWith("id", "uuid-1");
      });
    });

    it("optimistically updates the displayed status before the server responds", async () => {
      // Never resolve so we can inspect the optimistic state
      mockEq.mockReturnValueOnce(new Promise(() => {}));
      const user = userEvent.setup();
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);

      await user.selectOptions(screen.getByTestId("status-select"), "in_progress");

      const select = screen.getByTestId("status-select") as HTMLSelectElement;
      expect(select.value).toBe("in_progress");
    });

    it("reverts the status if the Supabase update fails", async () => {
      mockEq.mockResolvedValueOnce({ error: { message: "Network error" } });
      const user = userEvent.setup();
      render(<AdminRequestsTable initialRequests={[BASE_REQUEST]} />);

      await user.selectOptions(screen.getByTestId("status-select"), "completed");

      await waitFor(() => {
        const select = screen.getByTestId("status-select") as HTMLSelectElement;
        expect(select.value).toBe("pending");
      });
    });
  });
});
