import { z } from "zod";

export const racquetJobSchema = z
  .object({
    racquet: z.string().min(1, "Racquet is required").max(200),
    hybrid: z.boolean(),
    // used when hybrid = false
    string_name: z.string().max(200).optional(),
    // used when hybrid = true
    mains_string: z.string().max(200).optional(),
    crosses_string: z.string().max(200).optional(),
    mains_tension: z
      .number({ error: "Mains tension must be a number" })
      .min(30, "Minimum tension is 30 lbs")
      .max(80, "Maximum tension is 80 lbs"),
    crosses_tension: z
      .number({ error: "Crosses tension must be a number" })
      .min(30, "Minimum tension is 30 lbs")
      .max(80, "Maximum tension is 80 lbs"),
    bring_own_string: z.boolean(),
    stenciling: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.bring_own_string) return; // string fields not required if customer brings their own
    if (!data.hybrid) {
      if (!data.string_name || data.string_name.trim() === "") {
        ctx.addIssue({
          code: "custom",
          message: "String selection is required",
          path: ["string_name"],
        });
      }
    } else {
      if (!data.mains_string || data.mains_string.trim() === "") {
        ctx.addIssue({
          code: "custom",
          message: "Mains string is required",
          path: ["mains_string"],
        });
      }
      if (!data.crosses_string || data.crosses_string.trim() === "") {
        ctx.addIssue({
          code: "custom",
          message: "Crosses string is required",
          path: ["crosses_string"],
        });
      }
    }
  });

export const stringingRequestSchema = z.object({
  customer_name: z.string().min(1, "Name is required").max(100),
  customer_email: z.string().email("Invalid email address"),
  customer_phone: z
    .string()
    .min(7, "Phone number is required")
    .max(30, "Phone number is too long"),
  expected_date: z.string().min(1, "Expected date is required"),
  racquets: z.array(racquetJobSchema).min(1, "At least one racquet is required"),
  notes: z.string().max(1000, "Notes must be under 1000 characters").optional(),
});

export type RacquetJob = z.infer<typeof racquetJobSchema>;
export type StringingRequestInput = z.infer<typeof stringingRequestSchema>;
