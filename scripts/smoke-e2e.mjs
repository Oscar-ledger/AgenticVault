#!/usr/bin/env node
/**
 * Minimal smoke checks against a running server (E2E sanity).
 * Start dev first: npm run dev
 *
 *   BASE_URL=http://127.0.0.1:3000 node scripts/smoke-e2e.mjs
 *   READ_API_SECRET=xxx node scripts/smoke-e2e.mjs   # also tests protected read with header
 */
const base = (process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const secret = process.env.READ_API_SECRET?.trim();

async function get(path, headers = {}) {
  const r = await fetch(`${base}${path}`, { headers });
  return { status: r.status, json: () => r.json().catch(() => ({})) };
}

async function main() {
  const h = await get("/api/health");
  if (h.status !== 200) {
    console.error("FAIL /api/health", h.status, "- is the server running?");
    process.exit(1);
  }
  console.log("OK /api/health");

  const tx = await get("/api/transactions");
  if (secret) {
    if (tx.status === 401) console.log("OK GET /api/transactions blocked without auth (READ_API_SECRET set)");
    else console.warn("WARN expected 401 without auth when READ_API_SECRET set, got", tx.status);
    const tx2 = await get("/api/transactions", { "X-Read-Secret": secret });
    if (tx2.status !== 200) {
      console.error("FAIL GET /api/transactions with X-Read-Secret", tx2.status);
      process.exit(1);
    }
    console.log("OK GET /api/transactions with X-Read-Secret");
  } else {
    if (tx.status !== 200) {
      console.error("FAIL GET /api/transactions", tx.status);
      process.exit(1);
    }
    console.log("OK GET /api/transactions (open read mode)");
  }

  if (secret) {
    const ag0 = await get("/api/agents");
    if (ag0.status !== 401) console.warn("WARN GET /api/agents without secret expected 401, got", ag0.status);
    else console.log("OK GET /api/agents blocked without auth");
  }
  const agents = await get("/api/agents", secret ? { "X-Read-Secret": secret } : {});
  if (agents.status !== 200) {
    console.error("FAIL GET /api/agents", agents.status);
    process.exit(1);
  }
  console.log("OK GET /api/agents" + (secret ? " (X-Read-Secret)" : ""));

  console.log("\nSmoke E2E passed.\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
