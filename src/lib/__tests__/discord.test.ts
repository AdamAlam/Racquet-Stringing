import { describe, it, expect, vi, beforeEach } from "vitest";
import { sendDiscordNotification } from "@/lib/discord";

const BASE_REQUEST = {
  id: "test-uuid-123",
  customer_name: "Jane Smith",
  customer_email: "jane@example.com",
  customer_phone: "5551234567",
  expected_date: "2026-03-15",
  notes: undefined,
  racquets: [
    {
      racquet: "Babolat Pure Drive",
      bring_own_string: false,
      hybrid: false,
      string_name: "Solinco Hyper-G 16",
      mains_string: undefined,
      crosses_string: undefined,
      mains_tension: 52,
      crosses_tension: 50,
      stenciling: false,
    },
  ],
};

describe("sendDiscordNotification", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("does nothing when DISCORD_WEBHOOK_URL is not set", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "");
    await sendDiscordNotification(BASE_REQUEST);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("POSTs to the webhook URL", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification(BASE_REQUEST);
    expect(fetch).toHaveBeenCalledWith(
      "https://discord.com/api/webhooks/test",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("sends correct embed for a single standard string", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification(BASE_REQUEST);

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;

    expect(fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Customer", value: "Jane Smith" }),
        expect.objectContaining({ name: "Email", value: "jane@example.com" }),
        expect.objectContaining({ name: "Phone", value: "5551234567" }),
        expect.objectContaining({ name: "Expected Date", value: "2026-03-15" }),
        expect.objectContaining({ name: "String", value: "Solinco Hyper-G 16" }),
        expect.objectContaining({ name: "Racquet", value: "Babolat Pure Drive" }),
      ])
    );
  });

  it("shows 'BYO string' in embed when customer brings their own string", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification({
      ...BASE_REQUEST,
      racquets: [
        { ...BASE_REQUEST.racquets[0], bring_own_string: true, string_name: undefined },
      ],
    });

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    const stringField = fields.find((f) => f.name === "String");
    expect(stringField?.value).toBe("BYO string");
  });

  it("shows hybrid mains/crosses strings in embed", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification({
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
    });

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    const stringField = fields.find((f) => f.name === "String");
    expect(stringField?.value).toContain("Hybrid");
    expect(stringField?.value).toContain("Luxilon ALU Power 16L");
    expect(stringField?.value).toContain("Wilson NXT 16");
  });

  it("numbers racquet fields when there are multiple racquets", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification({
      ...BASE_REQUEST,
      racquets: [
        BASE_REQUEST.racquets[0],
        {
          ...BASE_REQUEST.racquets[0],
          racquet: "Head Speed Pro",
          string_name: "Babolat RPM Blast 16",
        },
      ],
    });

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    const fieldNames = fields.map((f) => f.name);
    expect(fieldNames).toContain("Racquet #1");
    expect(fieldNames).toContain("Racquet #2");
    expect(fieldNames).toContain("String #1");
    expect(fieldNames).toContain("String #2");
  });

  it("includes stenciling in tensions field", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification({
      ...BASE_REQUEST,
      racquets: [{ ...BASE_REQUEST.racquets[0], stenciling: true }],
    });

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    const tensionsField = fields.find((f) => f.name === "Tensions");
    expect(tensionsField?.value).toContain("Stenciling");
  });

  it("includes notes when provided", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification({ ...BASE_REQUEST, notes: "Please rush this job" });

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    expect(fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Notes", value: "Please rush this job" }),
      ])
    );
  });

  it("omits notes field when not provided", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification(BASE_REQUEST);

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    const fields: { name: string; value: string }[] = body.embeds[0].fields;
    expect(fields.find((f) => f.name === "Notes")).toBeUndefined();
  });

  it("includes request ID in the footer", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    await sendDiscordNotification(BASE_REQUEST);

    const body = JSON.parse((fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.embeds[0].footer.text).toContain("test-uuid-123");
  });

  it("throws when the webhook returns a non-OK response", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://discord.com/api/webhooks/test");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 400, statusText: "Bad Request" })
    );

    await expect(sendDiscordNotification(BASE_REQUEST)).rejects.toThrow(
      "Discord webhook failed"
    );
  });
});
