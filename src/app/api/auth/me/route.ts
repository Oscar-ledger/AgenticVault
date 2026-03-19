import { NextRequest, NextResponse } from "next/server";
import { getAuthRole } from "@/lib/auth-request";

const SESSION_COOKIE = "agenticvault_session";

function parseSessionToken(token: string): { address: string; chainId: string; exp: number } | null {
  try {
    const payload = JSON.parse(
      Buffer.from(token, "base64url").toString("utf8")
    ) as { address: string; chainId: string; exp: number };
    if (payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * GET /api/auth/me
 * Returns the authenticated wallet and role (from session cookie).
 * role: 'admin' | 'viewer' — only for browser sessions; empty list = everyone admin.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  const session = parseSessionToken(token);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  const role = getAuthRole(request);
  return NextResponse.json({
    authenticated: true,
    address: session.address,
    chainId: session.chainId,
    role: role ?? undefined,
  });
}
