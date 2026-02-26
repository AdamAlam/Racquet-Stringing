import { createServiceRoleClient } from "@/lib/supabase/server";
import { AdminRequestsTable } from "@/components/admin-requests-table";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = createServiceRoleClient();

  const { data: requests, error } = await supabase
    .from("stringing_requests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="text-destructive">
        Failed to load requests: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Stringing Requests</h1>
        <p className="text-muted-foreground mt-1">
          {requests?.length ?? 0} total request{requests?.length !== 1 ? "s" : ""}
        </p>
      </div>
      <AdminRequestsTable initialRequests={requests ?? []} />
    </div>
  );
}
