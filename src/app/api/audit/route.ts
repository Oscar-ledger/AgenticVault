import { NextRequest, NextResponse } from "next/server";
import { isReadApiAllowed, READ_API_FORBIDDEN } from "@/lib/api-read-access";
import { listAudit } from "@/lib/server-audit";

/**
 * GET /api/audit?limit=50 — List recent audit entries (status changes: approvals, rejections, confirmations).
 */
export async function GET(request: NextRequest) {
  if (!isReadApiAllowed(request)) {
    return NextResponse.json(READ_API_FORBIDDEN, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const limit = searchParams.get("limit");
  const entries = listAudit(limit ? parseInt(limit, 10) : 50);
  return NextResponse.json({ entries });
}
