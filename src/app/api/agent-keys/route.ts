import { NextRequest, NextResponse } from "next/server";
import { createApiKey, listKeysByAgent } from "@/lib/server-api-keys";
import { getAuthRole } from "@/lib/auth-request";

/**
 * GET /api/agent-keys?agentId= — List API key metadata for an agent (no actual keys).
 * Requires authentication.
 */
export async function GET(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const agentId = searchParams.get("agentId");
  if (!agentId) {
    return NextResponse.json({ error: "Missing agentId" }, { status: 400 });
  }
  const keys = listKeysByAgent(agentId);
  return NextResponse.json({ keys });
}

/**
 * POST /api/agent-keys — Create an API key for an agent.
 * Body: { agentId: string }
 * Returns: { apiKey: string, id: string } (key only shown once; store it securely).
 * Requires session (UI only).
 */
export async function POST(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as { agentId?: string };
    const agentId = body.agentId;
    if (!agentId || typeof agentId !== "string") {
      return NextResponse.json(
        { error: "Missing agentId" },
        { status: 400 }
      );
    }
    const result = createApiKey(agentId.trim());
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ apiKey: result.apiKey, id: result.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
