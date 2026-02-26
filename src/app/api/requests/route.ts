import { NextRequest, NextResponse } from "next/server";
import { stringingRequestSchema } from "@/lib/validations";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendDiscordNotification } from "@/lib/discord";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = stringingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const supabase = createServiceRoleClient();

  const { data, error } = await supabase
    .from("stringing_requests")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error) {
    console.error("Supabase insert error:", error);
    return NextResponse.json({ error: "Failed to save request" }, { status: 500 });
  }

  // Fire-and-forget — Discord latency never blocks the user response
  sendDiscordNotification({ ...parsed.data, id: data.id }).catch(console.error);

  return NextResponse.json({ success: true, id: data.id }, { status: 201 });
}
