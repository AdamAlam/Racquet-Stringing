import { describe, it, expect } from "vitest";
import { stringingRequestSchema, racquetJobSchema } from "@/lib/validations";

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------

const validSingleRacquet = {
  racquet: "Babolat Pure Drive",
  bring_own_string: false,
  hybrid: false,
  string_name: "Solinco Hyper-G 16",
  mains_string: undefined,
  crosses_string: undefined,
  mains_tension: 52,
  crosses_tension: 50,
  stenciling: false,
};

const validRequest = {
  customer_name: "Jane Smith",
  customer_email: "jane@example.com",
  customer_phone: "5551234567",
  expected_date: "2026-03-15",
  racquets: [validSingleRacquet],
  notes: "",
};

// ---------------------------------------------------------------------------
// racquetJobSchema
// ---------------------------------------------------------------------------

describe("racquetJobSchema", () => {
  describe("single string (non-hybrid, not BYO)", () => {
    it("accepts a valid entry", () => {
      expect(racquetJobSchema.safeParse(validSingleRacquet).success).toBe(true);
    });

    it("requires string_name when not hybrid and not BYO", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        string_name: "",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("string_name");
      }
    });

    it("requires string_name to be non-whitespace", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        string_name: "   ",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("hybrid stringing", () => {
    const validHybrid = {
      ...validSingleRacquet,
      hybrid: true,
      string_name: undefined,
      mains_string: "Luxilon ALU Power 16L",
      crosses_string: "Wilson NXT 16",
    };

    it("accepts a valid hybrid entry", () => {
      expect(racquetJobSchema.safeParse(validHybrid).success).toBe(true);
    });

    it("requires mains_string when hybrid", () => {
      const result = racquetJobSchema.safeParse({
        ...validHybrid,
        mains_string: "",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("mains_string");
      }
    });

    it("requires crosses_string when hybrid", () => {
      const result = racquetJobSchema.safeParse({
        ...validHybrid,
        crosses_string: "",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("crosses_string");
      }
    });

    it("reports both missing string errors at once", () => {
      const result = racquetJobSchema.safeParse({
        ...validHybrid,
        mains_string: "",
        crosses_string: "",
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join("."));
        expect(paths).toContain("mains_string");
        expect(paths).toContain("crosses_string");
      }
    });
  });

  describe("bring own string", () => {
    const validBYO = {
      ...validSingleRacquet,
      bring_own_string: true,
      string_name: undefined,
    };

    it("accepts a BYO entry without any string fields", () => {
      expect(racquetJobSchema.safeParse(validBYO).success).toBe(true);
    });

    it("does not require string_name when BYO", () => {
      const result = racquetJobSchema.safeParse({
        ...validBYO,
        string_name: "",
      });
      expect(result.success).toBe(true);
    });

    it("does not require hybrid strings when BYO + hybrid checked", () => {
      const result = racquetJobSchema.safeParse({
        ...validBYO,
        hybrid: true,
        mains_string: "",
        crosses_string: "",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("tension validation", () => {
    it("rejects mains_tension below 30", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        mains_tension: 29,
      });
      expect(result.success).toBe(false);
    });

    it("rejects mains_tension above 80", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        mains_tension: 81,
      });
      expect(result.success).toBe(false);
    });

    it("rejects crosses_tension below 30", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        crosses_tension: 29,
      });
      expect(result.success).toBe(false);
    });

    it("rejects crosses_tension above 80", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        crosses_tension: 81,
      });
      expect(result.success).toBe(false);
    });

    it("accepts boundary tensions of 30 and 80", () => {
      expect(
        racquetJobSchema.safeParse({
          ...validSingleRacquet,
          mains_tension: 30,
          crosses_tension: 80,
        }).success
      ).toBe(true);
    });

    it("accepts decimal tensions at 0.1 precision", () => {
      expect(
        racquetJobSchema.safeParse({
          ...validSingleRacquet,
          mains_tension: 52.3,
          crosses_tension: 49.7,
        }).success
      ).toBe(true);
    });
  });

  describe("racquet field", () => {
    it("rejects an empty racquet name", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        racquet: "",
      });
      expect(result.success).toBe(false);
    });

    it("rejects a racquet name over 200 chars", () => {
      const result = racquetJobSchema.safeParse({
        ...validSingleRacquet,
        racquet: "A".repeat(201),
      });
      expect(result.success).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// stringingRequestSchema
// ---------------------------------------------------------------------------

describe("stringingRequestSchema", () => {
  it("accepts a valid request with one racquet", () => {
    expect(stringingRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it("accepts a valid request with multiple racquets", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      racquets: [
        validSingleRacquet,
        {
          ...validSingleRacquet,
          racquet: "Head Speed Pro",
          string_name: "Babolat RPM Blast 16",
          mains_tension: 55,
          crosses_tension: 53,
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty racquets array", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      racquets: [],
    });
    expect(result.success).toBe(false);
  });

  it("requires customer_name", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      customer_name: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      customer_email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a phone number that is too short", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      customer_phone: "123",
    });
    expect(result.success).toBe(false);
  });

  it("requires expected_date", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      expected_date: "",
    });
    expect(result.success).toBe(false);
  });

  it("allows notes to be omitted", () => {
    const { notes: _notes, ...withoutNotes } = validRequest;
    expect(stringingRequestSchema.safeParse(withoutNotes).success).toBe(true);
  });

  it("rejects notes over 1000 characters", () => {
    const result = stringingRequestSchema.safeParse({
      ...validRequest,
      notes: "x".repeat(1001),
    });
    expect(result.success).toBe(false);
  });
});
