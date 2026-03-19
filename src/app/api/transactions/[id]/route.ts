import { NextRequest, NextResponse } from "next/server";
import { isReadApiAllowed, READ_API_FORBIDDEN } from "@/lib/api-read-access";
import { getTransaction, updateTransaction } from "@/lib/server-tx-store";
import { appendAudit } from "@/lib/server-audit";
import { notifyWebhook } from "@/lib/server-webhook";
import { getAuth } from "@/lib/auth-request";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isReadApiAllowed(request)) {
    return NextResponse.json(READ_API_FORBIDDEN, { status: 401 });
  }
  const { id } = await params;
  const tx = getTransaction(id);
  if (!tx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(tx);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!getAuth(request)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const { id } = await params;
  const tx = getTransaction(id);
  if (!tx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const body = await request.json().catch(() => ({})) as {
    status?: "pending" | "submitted" | "confirmed" | "failed" | "rejected";
    txHash?: string;
    confirmedAt?: number;
    error?: string;
  };
  const updated = updateTransaction(id, {
    ...(body.status && { status: body.status }),
    ...(body.txHash && { txHash: body.txHash }),
    ...(body.confirmedAt && { confirmedAt: body.confirmedAt }),
    ...(body.error !== undefined && { error: body.error }),
  });
  if (updated && body.status && body.status !== tx.status) {
    appendAudit({
      txId: id,
      status: body.status,
      by: "api",
      txHash: body.txHash,
      error: body.error,
    });
    if (updated.webhookUrl) notifyWebhook(updated);
  }
  return NextResponse.json(updated);
}
