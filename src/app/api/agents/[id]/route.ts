import { NextRequest, NextResponse } from "next/server";
import { isReadApiAllowed, READ_API_FORBIDDEN } from "@/lib/api-read-access";
import { getAgent, updateAgent, removeAgent } from "@/lib/server-agents";
import { getAuthRole } from "@/lib/auth-request";
import type { Agent, ChainId } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(
  request: NextRequest,
  { params }: Params
) {
  if (!isReadApiAllowed(request)) {
    return NextResponse.json(READ_API_FORBIDDEN, { status: 401 });
  }
  const { id } = await params;
  const agent = getAgent(id);
  if (!agent) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(agent);
}

export async function PATCH(
  request: NextRequest,
  { params }: Params
) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const { id } = await params;
  try {
    const body = (await request.json()) as Partial<Agent>;
    const updated = updateAgent(id, {
      name: body.name,
      walletAddress: body.walletAddress,
      allowedChains: body.allowedChains as ChainId[] | undefined,
      perTxLimitUsd: body.perTxLimitUsd,
      perDayLimitUsd: body.perDayLimitUsd,
      paused: body.paused,
    });
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: Params
) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const { id } = await params;
  const removed = removeAgent(id);
  if (!removed) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
