"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { FileText } from "lucide-react";
import Link from "next/link";

interface AuditEntry {
  txId: string;
  status: string;
  at: number;
  by?: string;
  txHash?: string;
  error?: string;
}

const statusVariant: Record<string, "default" | "secondary" | "success" | "destructive" | "warning"> = {
  pending: "warning",
  submitted: "secondary",
  confirmed: "success",
  failed: "destructive",
  rejected: "destructive",
};

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit?limit=100")
      .then((res) => res.json())
      .then((data) => setEntries(data.entries ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit log</h1>
        <p className="text-muted-foreground">
          Recent status changes: approvals, rejections, and confirmations.
        </p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Activity
          </CardTitle>
          <CardDescription>
            Who changed what and when. Use this for compliance and debugging.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading…</div>
          ) : entries.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No audit entries yet. Status changes will appear here.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Tx hash</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e, i) => (
                  <TableRow key={`${e.txId}-${e.at}-${i}`}>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(e.at)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/transactions?tx=${e.txId}`}
                        className="font-mono text-xs text-primary hover:underline"
                      >
                        {e.txId}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[e.status] ?? "default"}>
                        {e.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {e.by ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {e.txHash ? (
                        <a
                          href="#"
                          className="text-primary hover:underline"
                          title={e.txHash}
                        >
                          {e.txHash.slice(0, 10)}…
                        </a>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                      {e.error ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
