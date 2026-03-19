import { NextRequest, NextResponse } from "next/server";
import { isReadApiAllowed, READ_API_FORBIDDEN } from "@/lib/api-read-access";
import { listAgents, addAgent } from "@/lib/server-agents";
import type { Agent, ChainId } from "@/types";

export async function GET(request: NextRequest) {
  if (!isReadApiAllowed(request)) {
    return NextResponse.json(READ_API_FORBIDDEN, { status: 401 });
  }
  const agents = listAgents();
  return NextResponse.json({ agents });
}

type PostBody = Omit<Agent, "id" | "createdAt" | "updatedAt">;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as PostBody;
    const { name, walletAddress, allowedChains } = body;
    if (!name || !walletAddress || !Array.isArray(allowedChains)) {
      return NextResponse.json(
        { error: "Missing required fields: name, walletAddress, allowedChains" },
        { status: 400 }
      );
    }
    const agent = addAgent({
      name,
      walletAddress,
      allowedChains: allowedChains as ChainId[],
      perTxLimitUsd: body.perTxLimitUsd,
      perDayLimitUsd: body.perDayLimitUsd,
      paused: body.paused,
    });
    return NextResponse.json(agent, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
