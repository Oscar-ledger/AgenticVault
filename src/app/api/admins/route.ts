import { NextRequest, NextResponse } from "next/server";
import { getAuthRole } from "@/lib/auth-request";
import { getAdminAddresses, setAdmins } from "@/lib/server-admins";

/**
 * GET /api/admins — List admin addresses (admin only).
 */
export async function GET(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const addresses = getAdminAddresses();
  return NextResponse.json({ addresses });
}

/**
 * PATCH /api/admins — Set admin list (admin only). Body: { addresses: string[] }
 * Empty array = no explicit list, so everyone with a session is treated as admin (backward compat).
 */
export async function PATCH(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as { addresses?: string[] };
    const addresses = Array.isArray(body.addresses)
      ? body.addresses.filter((a) => typeof a === "string")
      : [];
    setAdmins(addresses);
    return NextResponse.json({ addresses: getAdminAddresses() });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
