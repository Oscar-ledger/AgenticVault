import { NextRequest, NextResponse } from "next/server";
import { getStatement, setStatement } from "@/lib/server-statement";
import { getAuthRole } from "@/lib/auth-request";

/**
 * GET /api/statement — returns the shared agentic statement (for everyone).
 */
export async function GET() {
  const statement = getStatement();
  return NextResponse.json({ statement });
}

/**
 * POST /api/statement — set the shared agentic statement (stored for everyone).
 * Body: { statement: string }
 * Requires authentication (session or API key).
 */
export async function POST(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  try {
    const body = await request.json();
    const text = typeof body.statement === "string" ? body.statement.trim() : null;
    setStatement(text || null);
    return NextResponse.json({ statement: getStatement() });
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
}
