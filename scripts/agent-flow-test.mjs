#!/usr/bin/env node
/**
 * Test the agent flow: register agent, then create intent (with API key from UI).
 * Usage:
 *   1. Start the app: npm run dev
 *   2. In the UI: Agents → Add agent → Create API key, copy the key.
 *   3. Run: BASE_URL=http://localhost:3000 API_KEY=av_xxx AGENT_ID=agent_xxx node scripts/agent-flow-test.mjs
 *   Or with no env: prompts for BASE_URL, API_KEY, AGENT_ID (or creates agent and uses that id).
 */
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const API_KEY = process.env.API_KEY;
const AGENT_ID = process.env.AGENT_ID;

async function main() {
  let agentId = AGENT_ID;
  let apiKey = API_KEY;

  if (!agentId || !apiKey) {
    console.log("Agent flow test (optional: set BASE_URL, API_KEY, AGENT_ID)");
    if (!agentId) {
      const res = await fetch(`${BASE_URL}/api/agents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Bot",
          walletAddress: "0x0000000000000000000000000000000000000001",
          allowedChains: ["ethereum", "base"],
        }),
      });
      if (!res.ok) {
        console.error("Register agent failed:", res.status, await res.text());
        process.exit(1);
      }
      const agent = await res.json();
      agentId = agent.id;
      console.log("Registered agent:", agentId);
    }
    if (!apiKey) {
      console.log("No API_KEY set. Create a key in the UI: Agents → your agent → key icon.");
      console.log("Then run: API_KEY=av_... AGENT_ID=" + agentId + " node scripts/agent-flow-test.mjs");
      process.exit(0);
    }
  }

  const res = await fetch(`${BASE_URL}/api/transactions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
    },
    body: JSON.stringify({
      agentId,
      chainId: "ethereum",
      to: "0x1234567890123456789012345678901234567890",
      valueWei: "1000000000000000",
      valueUsd: 1,
      reason: "Agent flow test",
    }),
  });

  if (res.status === 429) {
    console.log("Rate limited. Retry in 60s.");
    process.exit(1);
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("Create intent failed:", res.status, err);
    process.exit(1);
  }

  const tx = await res.json();
  console.log("Created intent:", tx.id, "status:", tx.status);
  console.log("Go to", BASE_URL + "/transactions", "and click Approve to complete the flow.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
