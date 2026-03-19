/**
 * Standard message used for wallet authentication (SIWE-style).
 * Same format used in UI and API so agents can get a challenge and sign it.
 */
const DOMAIN = "AgenticVault";
const PURPOSE = "Sign in to authenticate your wallet for agentic spending and deposits.";

export function buildAuthMessage(params: {
  address: string;
  nonce: string;
  issuedAt: string; // ISO
}): string {
  return [
    `${DOMAIN} wants you to sign in.`,
    "",
    PURPOSE,
    "",
    `Address: ${params.address}`,
    `Nonce: ${params.nonce}`,
    `Issued at: ${params.issuedAt}`,
  ].join("\n");
}

export function generateNonce(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
