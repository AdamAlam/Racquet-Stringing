import { StringingRequestInput } from "@/lib/validations";

interface DiscordEmbed {
  title: string;
  color: number;
  fields: { name: string; value: string; inline?: boolean }[];
  footer: { text: string };
  timestamp: string;
}

export async function sendDiscordNotification(
  request: StringingRequestInput & { id: string }
): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn("DISCORD_WEBHOOK_URL not set — skipping notification");
    return;
  }

  const racquetFields = request.racquets.flatMap((job, i) => {
    const label = request.racquets.length > 1 ? ` #${i + 1}` : "";
    const stringValue = job.bring_own_string
      ? "BYO string"
      : job.hybrid
      ? `Hybrid\nM: ${job.mains_string}\nX: ${job.crosses_string}`
      : (job.string_name ?? "");
    return [
      { name: `Racquet${label}`, value: job.racquet, inline: true },
      { name: `String${label}`, value: stringValue, inline: true },
      {
        name: `Tensions${label}`,
        value: `M: ${job.mains_tension} lbs | X: ${job.crosses_tension} lbs${job.stenciling ? " | Stenciling" : ""}`,
        inline: true,
      },
    ];
  });

  const embed: DiscordEmbed = {
    title: "🎾 New Stringing Request",
    color: 0x22c55e,
    fields: [
      { name: "Customer", value: request.customer_name, inline: true },
      { name: "Email", value: request.customer_email, inline: true },
      { name: "Phone", value: request.customer_phone, inline: true },
      { name: "Expected Date", value: request.expected_date, inline: true },
      { name: "# Racquets", value: String(request.racquets.length), inline: true },
      { name: "\u200b", value: "\u200b", inline: true }, // spacer to align grid
      ...racquetFields,
      ...(request.notes
        ? [{ name: "Notes", value: request.notes, inline: false }]
        : []),
    ],
    footer: { text: `Request ID: ${request.id}` },
    timestamp: new Date().toISOString(),
  };

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [embed] }),
  });

  if (!response.ok) {
    throw new Error(`Discord webhook failed: ${response.status} ${response.statusText}`);
  }
}
