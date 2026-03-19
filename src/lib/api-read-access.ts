import { NextRequest } from "next/server";
import { getAuth, getSession } from "@/lib/auth-request";

/**
 * When READ_API_SECRET is set, sensitive GET routes require one of:
 * - Valid session cookie (browser, signed in)
 * - Valid X-API-Key / Bearer (agents polling with key)
 * - Header X-Read-Secret matching READ_API_SECRET (scripts, monitoring)
 *
 * When unset, all reads stay open (local dev / backward compatible).
 */
export function isReadApiAllowed(request: NextRequest): boolean {
  const secret = process.env.READ_API_SECRET?.trim();
  if (!secret) return true;
  if (getSession(request)) return true;
  if (getAuth(request)) return true;
  const x = request.headers.get("x-read-secret");
  return Boolean(x && x === secret);
}

export const READ_API_FORBIDDEN = {
  error:
    "Read access requires sign-in, X-API-Key, or X-Read-Secret (set READ_API_SECRET on server)",
};
