# Try all flows

Start the app first:

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## 1. Human-only flow (no agents)

1. **Connect wallet** — Click the wallet button in the header (or go to Settings). Connect MetaMask, Rabby, Phantom, or Ledger.
2. **Sign in** — Choose "Sign in to authenticate" so the app stores your session.
3. **Dashboard** — You should see spending (0), budget gauge, recent transactions (empty at first).
4. **Create an intent manually** — Go to **Transactions** → "New payment request". Pick chain, agent (or leave as manual), recipient, amount, reason → Create.
5. **Approve** — In the same table, click **Approve** on the pending row. Sign in your wallet; the row updates to submitted/confirmed when the tx is broadcast.
6. **Policies** — Go to **Policies**. Set per-tx and per-day limits; add a recipient to the whitelist (required for approvals).
7. **Audit** — Go to **Audit**. You should see the approval/rejection entry for the transaction.

---

## 2. Agent + human approval flow

1. **Register an agent (UI)** — Go to **Agents** → "Add agent". Name, wallet address (any EVM/Solana address), allowed chains → Add.
2. **Create API key** — On the same agent row, click the key icon. "Create new key" → copy the `av_...` key (shown once).
3. **Create intent via API** — From terminal (with the app running):
   ```bash
   node scripts/agent-flow-test.mjs
   ```
   Or use curl (replace `av_YOUR_KEY` and `agent_YOUR_ID`):
   ```bash
   curl -s -X POST http://localhost:3000/api/transactions \
     -H "Content-Type: application/json" -H "X-API-Key: av_YOUR_KEY" \
     -d '{"agentId":"agent_xxx","chainId":"ethereum","to":"0x1234567890123456789012345678901234567890","valueWei":"1000000000000000","valueUsd":1,"reason":"Test"}'
   ```
4. **Approve in the UI** — Go to **Transactions**. You should see the new pending intent. Click **Approve** and sign.
5. **Optional: webhook** — When creating the intent, you can pass `webhookUrl` (HTTPS). When status changes, the server POSTs to that URL.

---

## 3. Roles (admin vs viewer)

1. **First user is admin** — With an empty admin list (default), everyone who signs in is an admin.
2. **Restrict admins** — Go to **Settings** → "Admin list". Add one address per line (EVM: lowercase). Save. Only those addresses can change Policies, Agents, API keys, and statement.
3. **Viewer** — Sign in with a wallet that is *not* in the admin list. You should:
   - See **Dashboard**, **Transactions**, **Audit**, **Agent API**, **Settings** (no Agents or Policies in the sidebar).
   - Be able to **approve** pending intents on Transactions.
   - Get 403 if you open `/agents` or `/policies` directly.
   - In Settings: role badge "viewer"; statement is read-only; no "Admin list" card.

---

## 4. Mobile layout

1. Resize the browser to a narrow width (or use DevTools device toolbar).
2. **Transactions** — Table is hidden; you see a card list with Approve / View tx.
3. **Agents** — Table is hidden; you see agent cards with Key, Edit, Pause, Remove.

---

## 5. Agent SDK (TypeScript)

From a Node script or another app:

```ts
import { AgenticVaultClient } from "./src/lib/agent-client";

const client = new AgenticVaultClient({
  baseUrl: "http://localhost:3000",
  apiKey: "av_...", // from Agents → API keys
});

const tx = await client.createIntent({
  agentId: "agent_...",
  chainId: "ethereum",
  to: "0x...",
  valueWei: "1000000000000000",
  valueUsd: 1,
  reason: "SDK test",
});
console.log("Created:", tx.id);
const updated = await client.waitForStatus(tx.id, { pollIntervalMs: 2000 });
console.log("Status:", updated.status);
```

Run the app first; create an agent and API key in the UI, then use that `agentId` and `apiKey` in the client.
