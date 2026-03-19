import { NextRequest, NextResponse } from "next/server";
import { verifyMessage } from "viem";
import { ed25519 } from "@noble/curves/ed25519";
import { PublicKey } from "@solana/web3.js";
import { buildAuthMessage } from "@/lib/auth-message";

const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const SESSION_COOKIE = "agenticvault_session";

type VerifyBody = {
  address: string;
  chainId: "evm" | "solana";
  message: string;
  signature: string; // hex for EVM, base64 for Solana
};

function createSessionToken(address: string, chainId: string): string {
  const payload = {
    address: chainId === "evm" ? address.toLowerCase() : address,
    chainId,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  };
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as VerifyBody;
    const { address, chainId, message, signature } = body;

    if (!address || !chainId || !message || !signature) {
      return NextResponse.json(
        { error: "Missing address, chainId, message, or signature" },
        { status: 400 }
      );
    }
    if (chainId !== "evm" && chainId !== "solana") {
      return NextResponse.json(
        { error: "chainId must be evm or solana" },
        { status: 400 }
      );
    }

    let valid = false;
    if (chainId === "evm") {
      const sigHex = signature.startsWith("0x") ? signature : `0x${signature}`;
      valid = await verifyMessage({
        address: address as `0x${string}`,
        message,
        signature: sigHex as `0x${string}`,
      });
    } else {
      const publicKey = new PublicKey(address);
      const msgBytes = new TextEncoder().encode(message);
      const sigBytes = Buffer.from(signature, "base64");
      if (sigBytes.length === 64) {
        valid = ed25519.verify(sigBytes, msgBytes, publicKey.toBytes());
      }
    }

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const token = createSessionToken(address, chainId);
    const res = NextResponse.json({
      ok: true,
      address: chainId === "evm" ? address.toLowerCase() : address,
      chainId,
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE_SEC,
      path: "/",
    });
    return res;
  } catch (e) {
    return NextResponse.json(
      { error: "Verification failed" },
      { status: 400 }
    );
  }
}
