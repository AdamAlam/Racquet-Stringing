import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Replace Radix Select with a plain native <select> so userEvent can interact
vi.mock("@/components/ui/select", () => ({
  Select: ({
    children,
    onValueChange,
    value,
  }: {
    children: React.ReactNode;
    onValueChange?: (v: string) => void;
    value?: string;
  }) => (
    <select
      data-testid="string-select"
      value={value ?? ""}
      onChange={(e) => onValueChange?.(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectValue: ({ placeholder }: { placeholder?: string }) => (
    <option value="">{placeholder}</option>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));

// Replace Calendar + Popover so we can click to set a date without real DOM events
vi.mock("@/components/ui/calendar", () => ({
  Calendar: ({
    onSelect,
  }: {
    onSelect?: (date: Date | undefined) => void;
  }) => (
    <button
      type="button"
      data-testid="calendar-pick"
      onClick={() => onSelect?.(new Date("2026-03-15"))}
    >
      Pick date
    </button>
  ),
}));

vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PopoverTrigger: ({
    children,
    asChild,
  }: {
    children: React.ReactNode;
    asChild?: boolean;
  }) => <>{children}</>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// ---------------------------------------------------------------------------
// Import component after mocks
// ---------------------------------------------------------------------------

import { RequestForm } from "@/components/request-form";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function setup() {
  const user = userEvent.setup();
  render(<RequestForm />);
  return { user };
}

async function fillContactInfo(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByPlaceholderText("Jane Smith"), "Jane Smith");
  await user.type(screen.getByPlaceholderText("jane@example.com"), "jane@example.com");
  await user.type(screen.getByPlaceholderText("+1 555 000 0000"), "5551234567");
  // Pick a date via the mocked calendar button
  await user.click(screen.getAllByTestId("calendar-pick")[0]);
}

async function selectString(user: ReturnType<typeof userEvent.setup>, value: string) {
  // The mocked select renders as a native <select>; grab the first one
  const selects = screen.getAllByTestId("string-select");
  await user.selectOptions(selects[0], value);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("RequestForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, id: "new-id" }),
      })
    );
  });

  describe("initial rendering", () => {
    it("renders all contact fields", () => {
      setup();
      expect(screen.getByPlaceholderText("Jane Smith")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("jane@example.com")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("+1 555 000 0000")).toBeInTheDocument();
    });

    it("renders racquet name input", () => {
      setup();
      expect(
        screen.getByPlaceholderText("e.g. Babolat Pure Drive 2023")
      ).toBeInTheDocument();
    });

    it("renders mains and crosses tension inputs", () => {
      setup();
      expect(screen.getByLabelText(/Mains Tension/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Crosses Tension/)).toBeInTheDocument();
    });

    it("renders hybrid and BYO checkboxes", () => {
      setup();
      expect(
        screen.getByLabelText(/Hybrid stringing/)
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText(/I'm bringing my own string/)
      ).toBeInTheDocument();
    });

    it("renders stenciling checkbox", () => {
      setup();
      expect(screen.getByLabelText(/Add stenciling/)).toBeInTheDocument();
    });

    it("renders add another racquet button", () => {
      setup();
      expect(
        screen.getByRole("button", { name: /Add Another Racquet/i })
      ).toBeInTheDocument();
    });

    it("does not show a remove button with only one racquet", () => {
      setup();
      expect(screen.queryByRole("button", { name: /Remove/i })).not.toBeInTheDocument();
    });
  });

  describe("BYO string checkbox", () => {
    it("hides string select when BYO is checked", async () => {
      const { user } = setup();
      expect(screen.getAllByTestId("string-select").length).toBeGreaterThan(0);

      await user.click(screen.getByLabelText(/I'm bringing my own string/));
      expect(screen.queryByTestId("string-select")).not.toBeInTheDocument();
    });

    it("hides hybrid checkbox when BYO is checked", async () => {
      const { user } = setup();
      await user.click(screen.getByLabelText(/I'm bringing my own string/));
      expect(screen.queryByLabelText(/Hybrid stringing/)).not.toBeInTheDocument();
    });

    it("restores string select when BYO is unchecked", async () => {
      const { user } = setup();
      await user.click(screen.getByLabelText(/I'm bringing my own string/));
      await user.click(screen.getByLabelText(/I'm bringing my own string/));
      expect(screen.getAllByTestId("string-select").length).toBeGreaterThan(0);
    });
  });

  describe("hybrid checkbox", () => {
    it("shows two string selects when hybrid is checked", async () => {
      const { user } = setup();
      expect(screen.getAllByTestId("string-select").length).toBe(1);

      await user.click(screen.getByLabelText(/Hybrid stringing/));
      expect(screen.getAllByTestId("string-select").length).toBe(2);
    });

    it("shows Mains String and Crosses String labels when hybrid", async () => {
      const { user } = setup();
      await user.click(screen.getByLabelText(/Hybrid stringing/));
      // Check the label text directly — the mocked <select> doesn't forward
      // the id that FormLabel's htmlFor expects, so getByLabelText won't work here
      expect(screen.getByText("Mains String")).toBeInTheDocument();
      expect(screen.getByText("Crosses String")).toBeInTheDocument();
    });

    it("reverts to a single string select when hybrid is unchecked", async () => {
      const { user } = setup();
      await user.click(screen.getByLabelText(/Hybrid stringing/));
      await user.click(screen.getByLabelText(/Hybrid stringing/));
      expect(screen.getAllByTestId("string-select").length).toBe(1);
    });
  });

  describe("multiple racquets", () => {
    it("adds a second racquet card when the button is clicked", async () => {
      const { user } = setup();
      expect(screen.queryAllByPlaceholderText("e.g. Babolat Pure Drive 2023")).toHaveLength(1);

      await user.click(screen.getByRole("button", { name: /Add Another Racquet/i }));
      expect(screen.queryAllByPlaceholderText("e.g. Babolat Pure Drive 2023")).toHaveLength(2);
    });

    it("shows Remove buttons when there are multiple racquets", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: /Add Another Racquet/i }));
      expect(screen.getAllByRole("button", { name: /Remove/i })).toHaveLength(2);
    });

    it("removes a racquet card when Remove is clicked", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: /Add Another Racquet/i }));
      expect(screen.queryAllByPlaceholderText("e.g. Babolat Pure Drive 2023")).toHaveLength(2);

      await user.click(screen.getAllByRole("button", { name: /Remove/i })[1]);
      expect(screen.queryAllByPlaceholderText("e.g. Babolat Pure Drive 2023")).toHaveLength(1);
    });

    it("hides Remove button once back to one racquet", async () => {
      const { user } = setup();
      await user.click(screen.getByRole("button", { name: /Add Another Racquet/i }));
      await user.click(screen.getAllByRole("button", { name: /Remove/i })[0]);
      expect(screen.queryByRole("button", { name: /Remove/i })).not.toBeInTheDocument();
    });
  });

  describe("custom string input", () => {
    it("shows a text input when 'Other' is selected", async () => {
      const { user } = setup();
      await user.selectOptions(screen.getByTestId("string-select"), "Other");
      expect(screen.getByPlaceholderText("Enter string name...")).toBeInTheDocument();
    });

    it("hides the dropdown and shows Back button when Other is chosen", async () => {
      const { user } = setup();
      await user.selectOptions(screen.getByTestId("string-select"), "Other");
      expect(screen.queryByTestId("string-select")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Back/i })).toBeInTheDocument();
    });

    it("restores the dropdown when Back is clicked", async () => {
      const { user } = setup();
      await user.selectOptions(screen.getByTestId("string-select"), "Other");
      await user.click(screen.getByRole("button", { name: /Back/i }));
      expect(screen.getByTestId("string-select")).toBeInTheDocument();
    });
  });

  describe("form submission", () => {
    it("calls fetch with correct payload on valid submission", async () => {
      const { user } = setup();

      await fillContactInfo(user);
      await user.type(
        screen.getByPlaceholderText("e.g. Babolat Pure Drive 2023"),
        "Babolat Pure Drive"
      );
      await selectString(user, "Solinco Hyper-G 16");

      await user.click(screen.getByRole("button", { name: /Submit Request/i }));

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          "/api/requests",
          expect.objectContaining({ method: "POST" })
        );
      });

      const body = JSON.parse(
        (fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body
      );
      expect(body.customer_name).toBe("Jane Smith");
      expect(body.customer_email).toBe("jane@example.com");
      expect(body.racquets[0].racquet).toBe("Babolat Pure Drive");
      expect(body.racquets[0].string_name).toBe("Solinco Hyper-G 16");
    });

    it("navigates to /success after successful submission", async () => {
      const { user } = setup();
      await fillContactInfo(user);
      await user.type(
        screen.getByPlaceholderText("e.g. Babolat Pure Drive 2023"),
        "Babolat Pure Drive"
      );
      await selectString(user, "Solinco Hyper-G 16");
      await user.click(screen.getByRole("button", { name: /Submit Request/i }));

      await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/success"));
    });

    it("shows an error message when the API returns an error", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          json: async () => ({ error: "Failed to save request" }),
        })
      );

      const { user } = setup();
      await fillContactInfo(user);
      await user.type(
        screen.getByPlaceholderText("e.g. Babolat Pure Drive 2023"),
        "Babolat Pure Drive"
      );
      await selectString(user, "Solinco Hyper-G 16");
      await user.click(screen.getByRole("button", { name: /Submit Request/i }));

      await waitFor(() =>
        expect(screen.getByText("Failed to save request")).toBeInTheDocument()
      );
    });

    it("disables the submit button while submitting", async () => {
      // Never resolve so we can inspect the in-progress state
      vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));

      const { user } = setup();
      await fillContactInfo(user);
      await user.type(
        screen.getByPlaceholderText("e.g. Babolat Pure Drive 2023"),
        "Babolat Pure Drive"
      );
      await selectString(user, "Solinco Hyper-G 16");

      const submitBtn = screen.getByRole("button", { name: /Submit Request/i });
      await user.click(submitBtn);

      await waitFor(() =>
        expect(screen.getByRole("button", { name: /Submitting/i })).toBeDisabled()
      );
    });
  });
});
