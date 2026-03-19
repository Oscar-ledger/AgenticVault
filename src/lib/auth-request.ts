import { NextRequest } from "next/server";
import { getAgentIdFromApiKey } from "@/lib/server-api-keys";
import { isAdmin } from "@/lib/server-admins";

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

export type AuthResult =
  | { type: "session"; address: string; chainId: string }
  | { type: "api_key"; agentId: string }
  | null;

/**
 * Returns the authenticated identity from session cookie or X-API-Key / Bearer.
 * Use this to protect mutation routes.
 */
export function getAuth(request: NextRequest): AuthResult {
  const apiKey =
    request.headers.get("x-api-key")?.trim() ||
    (request.headers.get("authorization")?.startsWith("Bearer ")
      ? request.headers.get("authorization")!.slice(7).trim()
      : null);
  if (apiKey) {
    const agentId = getAgentIdFromApiKey(apiKey);
    if (agentId) return { type: "api_key", agentId };
  }
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const session = parseSessionToken(token);
    if (session) return { type: "session", address: session.address, chainId: session.chainId };
  }
  return null;
}

/** Require session only (e.g. for UI-only actions like creating API keys). */
export function getSession(request: NextRequest): { address: string; chainId: string } | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = parseSessionToken(token);
  return session ? { address: session.address, chainId: session.chainId } : null;
}

export type AuthRole = "admin" | "viewer" | null;

/**
 * Returns role for the current session (browser only). API key auth has no role.
 * Empty admin list = everyone is admin (backward compatible).
 */
export function getAuthRole(request: NextRequest): AuthRole {
  const session = getSession(request);
  if (!session) return null;
  return isAdmin(session.address) ? "admin" : "viewer";
}
