import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Mocks — must be declared before importing the route
// ---------------------------------------------------------------------------

const mockSingle = vi.fn();
const mockSelect = vi.fn(() => ({ single: mockSingle }));
const mockInsert = vi.fn(() => ({ select: mockSelect }));
const mockFrom = vi.fn(() => ({ insert: mockInsert }));

vi.mock("@/lib/supabase/server", () => ({
  createServiceRoleClient: () => ({ from: mockFrom }),
  createClient: vi.fn(),
}));

const mockSendDiscord = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/discord", () => ({
  sendDiscordNotification: (...args: unknown[]) => mockSendDiscord(...args),
}));

// Import after mocks are set up
const { POST } = await import("@/app/api/requests/route");

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const validPayload = {
  customer_name: "Jane Smith",
  customer_email: "jane@example.com",
  customer_phone: "5551234567",
  expected_date: "2026-03-15",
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

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost/api/requests", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("POST /api/requests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSingle.mockResolvedValue({ data: { id: "new-uuid" }, error: null });
  });

  it("returns 422 when the body fails validation", async () => {
    const res = await POST(makeRequest({ customer_name: "" }));
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.error).toBe("Validation failed");
  });

  it("returns 400 when the body is not valid JSON", async () => {
    const req = new NextRequest("http://localhost/api/requests", {
      method: "POST",
      body: "not json{{",
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 500 when Supabase insert fails", async () => {
    mockSingle.mockResolvedValueOnce({ data: null, error: { message: "DB error" } });
    const res = await POST(makeRequest(validPayload));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("Failed to save request");
  });

  it("returns 201 with the new id on success", async () => {
    const res = await POST(makeRequest(validPayload));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.id).toBe("new-uuid");
  });

  it("inserts into the stringing_requests table", async () => {
    await POST(makeRequest(validPayload));
    expect(mockFrom).toHaveBeenCalledWith("stringing_requests");
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
      customer_name: "Jane Smith",
      customer_email: "jane@example.com",
    }));
  });

  it("fires Discord notification after a successful insert", async () => {
    await POST(makeRequest(validPayload));
    // Give fire-and-forget a tick to run
    await new Promise((r) => setTimeout(r, 0));
    expect(mockSendDiscord).toHaveBeenCalledWith(
      expect.objectContaining({ id: "new-uuid", customer_name: "Jane Smith" })
    );
  });

  it("still returns 201 even if Discord notification fails", async () => {
    mockSendDiscord.mockRejectedValueOnce(new Error("Discord down"));
    const res = await POST(makeRequest(validPayload));
    expect(res.status).toBe(201);
  });
});
