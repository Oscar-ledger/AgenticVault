import { NextRequest, NextResponse } from "next/server";
import { buildAuthMessage, generateNonce } from "@/lib/auth-message";

/**
 * GET /api/auth/challenge?address=0x...&chainId=evm|solana
 * Returns the message the agent must sign to authenticate.
 * Agent signs this message with their wallet; then POST to /api/auth/verify.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");
  const chainId = searchParams.get("chainId"); // "evm" | "solana"

  if (!address || !chainId) {
    return NextResponse.json(
      { error: "Missing address or chainId" },
      { status: 400 }
    );
  }
  if (chainId !== "evm" && chainId !== "solana") {
    return NextResponse.json(
      { error: "chainId must be evm or solana" },
      { status: 400 }
    );
  }

  const nonce = generateNonce();
  const issuedAt = new Date().toISOString();
  const message = buildAuthMessage({ address, nonce, issuedAt });

  return NextResponse.json({
    message,
    nonce,
    issuedAt,
    address,
    chainId,
  });
}
