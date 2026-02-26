"use client";

import { useState } from "react";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type RequestStatus = "pending" | "in_progress" | "completed" | "cancelled";

interface RacquetJob {
  racquet: string;
  bring_own_string: boolean;
  hybrid: boolean;
  string_name?: string;
  mains_string?: string;
  crosses_string?: string;
  mains_tension: number;
  crosses_tension: number;
  stenciling: boolean;
}

interface StringingRequest {
  id: string;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  expected_date: string;
  racquets: RacquetJob[];
  notes: string | null;
  status: RequestStatus;
}

interface AdminRequestsTableProps {
  initialRequests: StringingRequest[];
}

export function AdminRequestsTable({ initialRequests }: AdminRequestsTableProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [updating, setUpdating] = useState<string | null>(null);

  const supabase = createClient();

  async function handleStatusChange(id: string, newStatus: RequestStatus) {
    setUpdating(id);

    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus } : r))
    );

    const { error } = await supabase
      .from("stringing_requests")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      console.error("Failed to update status:", error);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: initialRequests.find((ir) => ir.id === id)!.status }
            : r
        )
      );
    }

    setUpdating(null);
  }

  if (requests.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No stringing requests yet.
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Racquets</TableHead>
            <TableHead>Expected</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((req) => (
            <TableRow key={req.id} className="align-top">
              <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                {format(new Date(req.created_at), "MMM d, yyyy")}
              </TableCell>
              <TableCell>
                <div className="font-medium">{req.customer_name}</div>
              </TableCell>
              <TableCell>
                <div className="text-sm">{req.customer_email}</div>
                <div className="text-sm text-muted-foreground">{req.customer_phone}</div>
              </TableCell>
              <TableCell>
                <div className="space-y-3">
                  {req.racquets.map((job, i) => (
                    <div key={i} className="text-sm">
                      {req.racquets.length > 1 && (
                        <p className="text-xs font-medium text-muted-foreground mb-0.5">
                          #{i + 1}
                        </p>
                      )}
                      <p className="font-medium">{job.racquet}</p>
                      {job.bring_own_string ? (
                        <p className="text-xs font-medium text-amber-600">BYO string</p>
                      ) : job.hybrid ? (
                        <>
                          <p className="text-xs font-medium text-muted-foreground">Hybrid</p>
                          <p className="text-muted-foreground">M: {job.mains_string}</p>
                          <p className="text-muted-foreground">X: {job.crosses_string}</p>
                        </>
                      ) : (
                        <p className="text-muted-foreground">{job.string_name}</p>
                      )}
                      <p className="text-muted-foreground">
                        M: {job.mains_tension} / X: {job.crosses_tension} lbs
                      </p>
                      {job.stenciling && (
                        <p className="text-xs text-muted-foreground">+ stenciling</p>
                      )}
                    </div>
                  ))}
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap text-sm">
                {format(new Date(req.expected_date + "T00:00:00"), "MMM d, yyyy")}
              </TableCell>
              <TableCell className="max-w-[200px]">
                <p className="text-sm text-muted-foreground truncate">
                  {req.notes ?? "—"}
                </p>
              </TableCell>
              <TableCell>
                <Select
                  value={req.status}
                  onValueChange={(v) => handleStatusChange(req.id, v as RequestStatus)}
                  disabled={updating === req.id}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue>
                      <StatusBadge status={req.status} />
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
