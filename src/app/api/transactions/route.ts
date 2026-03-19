import { NextRequest, NextResponse } from "next/server";
import { isReadApiAllowed, READ_API_FORBIDDEN } from "@/lib/api-read-access";
import { validateTransaction } from "@/lib/guardrails";
import {
  createTransaction,
  listTransactions,
  getSpentInWindowMs,
} from "@/lib/server-tx-store";
import { getAgentIdFromApiKey } from "@/lib/server-api-keys";
import { isRateLimited, recordHit } from "@/lib/rate-limit";
import type { Agent, ChainId, Policy, WhitelistEntry } from "@/types";

function getRateLimitKey(request: NextRequest, apiKey: string | null): string {
  if (apiKey) return `key:${apiKey.slice(0, 12)}`;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "anon";
  return `ip:${ip}`;
}

function getApiKeyFromRequest(request: NextRequest): string | null {
  const header = request.headers.get("x-api-key");
  if (header) return header.trim();
  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  return null;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

type IntentBody = {
  agentId: string;
  chainId: ChainId;
  to: string;
  valueWei: string;
  valueUsd: number;
  reason?: string;
  /** Optional: webhook URL to notify when status changes (future use) */
  webhookUrl?: string;
  /** For server-side validation (required for agent-created intents) */
  policy?: Policy;
  agent?: Agent;
  whitelist?: WhitelistEntry[];
  spent24hUsd?: number;
};

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as IntentBody;
    let {
      agentId,
      chainId,
      to,
      valueWei,
      valueUsd,
      reason,
      webhookUrl,
      policy,
      agent,
      whitelist,
      spent24hUsd,
    } = body;

    const apiKey = getApiKeyFromRequest(request);
    const rateLimitKey = getRateLimitKey(request, apiKey);
    if (isRateLimited(rateLimitKey)) {
      return NextResponse.json(
        { error: "Too many requests", retryAfter: 60 },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }
    if (apiKey) {
      const keyAgentId = getAgentIdFromApiKey(apiKey);
      if (!keyAgentId) {
        return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
      }
      if (agentId && agentId !== keyAgentId) {
        return NextResponse.json({ error: "API key agentId does not match body agentId" }, { status: 403 });
      }
      agentId = keyAgentId;
    }

    if (!agentId || !chainId || !to || valueWei == null || valueUsd == null) {
      return NextResponse.json(
        {
          error: "Missing required fields",
          required: ["agentId", "chainId", "to", "valueWei", "valueUsd"],
        },
        { status: 400 }
      );
    }

    if (policy && agent && whitelist) {
      const spent24h =
        spent24hUsd ?? getSpentInWindowMs(ONE_DAY_MS);
      const getSpentInWindowUsd = () => spent24h;
      const isWhitelisted = (address: string, c: ChainId) =>
        whitelist.some(
          (e) =>
            e.chainId === c &&
            (e.address === address ||
              e.address.toLowerCase() === address.toLowerCase())
        );

      const result = validateTransaction({
        agent,
        policy,
        valueUsd,
        to,
        chainId,
        getSpentInWindowUsd,
        isWhitelisted,
      });

      if (!result.allowed) {
        return NextResponse.json(
          { error: "Validation failed", reason: result.reason },
          { status: 403 }
        );
      }
    }

    const tx = createTransaction({
      agentId,
      chainId,
      to,
      valueWei,
      valueUsd,
      reason,
      webhookUrl,
    });

    recordHit(rateLimitKey);
    return NextResponse.json(tx, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}

export async function GET(request: NextRequest) {
  if (!isReadApiAllowed(request)) {
    return NextResponse.json(READ_API_FORBIDDEN, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const agentId = searchParams.get("agentId") ?? undefined;
  const status = searchParams.get("status") as
    | "pending"
    | "submitted"
    | "confirmed"
    | "failed"
    | "rejected"
    | undefined;
  const limit = searchParams.get("limit");
  const transactions = listTransactions({
    agentId,
    status,
    limit: limit ? parseInt(limit, 10) : undefined,
  });
  return NextResponse.json({ transactions });
}
