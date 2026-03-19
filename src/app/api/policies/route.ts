import { NextRequest, NextResponse } from "next/server";
import {
  getPolicy,
  getWhitelist,
  setPolicy,
  setWhitelist,
  replacePolicyAndWhitelist,
} from "@/lib/server-policies";
import { getAuthRole } from "@/lib/auth-request";
import type { Policy, WhitelistEntry } from "@/types";

export async function GET() {
  const policy = getPolicy();
  const whitelist = getWhitelist();
  return NextResponse.json({ policy, whitelist });
}

type PatchBody = {
  policy?: Partial<Policy>;
  whitelist?: WhitelistEntry[];
};

export async function PATCH(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as PatchBody;
    if (body.policy !== undefined) setPolicy(body.policy);
    if (body.whitelist !== undefined) setWhitelist(body.whitelist);
    return NextResponse.json({
      policy: getPolicy(),
      whitelist: getWhitelist(),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

/** PUT replaces policy and whitelist entirely (for UI sync). */
type PutBody = { policy: Policy; whitelist: WhitelistEntry[] };

export async function PUT(request: NextRequest) {
  if (getAuthRole(request) !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as PutBody;
    if (!body.policy || !Array.isArray(body.whitelist)) {
      return NextResponse.json(
        { error: "Missing policy or whitelist" },
        { status: 400 }
      );
    }
    replacePolicyAndWhitelist(body.policy, body.whitelist);
    return NextResponse.json({
      policy: getPolicy(),
      whitelist: getWhitelist(),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
