import { NextRequest, NextResponse } from "next/server";
import { revokeKey } from "@/lib/server-api-keys";
import { getAuthRole } from "@/lib/auth-request";

type Params = { params: Promise<{ id: string }> };

/**
 * DELETE /api/agent-keys/[id] — Revoke an API key by id.
 * Requires session (UI only).
 */
export async function DELETE(
  request: NextRequest,
  { params }: Params
) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const { id } = await params;
  const ok = revokeKey(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
