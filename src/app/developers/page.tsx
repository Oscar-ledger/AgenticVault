"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CHAINS } from "@/lib/chains";
import { Code2, KeyRound, Send, RefreshCw, Bot, Wallet } from "lucide-react";

export default function DevelopersPage() {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Agent API</h1>
        <p className="text-muted-foreground">
          Build agent-native flows: authenticate, create intents, poll for human approval and status.
        </p>
      </div>

      <Card className="border-border bg-card border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Can agents do it?
          </CardTitle>
          <CardDescription>
            Yes. Agents can do everything via the API — no browser or human wallet required for creating intents.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <ul className="list-inside list-disc space-y-1">
            <li><strong>Register</strong> — POST /api/agents with a wallet address (e.g. from a keypair you generate).</li>
            <li><strong>Authenticate</strong> — Optional: GET challenge, sign with your key, POST verify to get a session cookie.</li>
            <li><strong>Create intents</strong> — POST /api/transactions with your agentId. A human approves in the dashboard.</li>
            <li><strong>Poll status</strong> — GET /api/transactions or GET /api/transactions/&lt;id&gt; until status is confirmed or rejected.</li>
          </ul>
          <p className="pt-2">
            Only <strong>approval</strong> requires a human with a connected wallet (MetaMask, Ledger, etc.). Agents never need to hold funds; they only request payments.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Agent onboarding: create a wallet and register
          </CardTitle>
          <CardDescription>
            Agents can create their own identity: generate a keypair, register it as an agent, then create intents. No UI required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-medium text-foreground mb-1">1. Generate a wallet (EVM or Solana)</p>
            <p className="text-muted-foreground mb-2">Use viem or @solana/web3.js to create a new keypair. Keep the private key secure (env or secret manager).</p>
            <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
{`// EVM (viem)
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
const pk = generatePrivateKey();
const account = privateKeyToAccount(pk);
const address = account.address; // 0x...

// Solana
import { Keypair } from '@solana/web3.js';
const kp = Keypair.generate();
const address = kp.publicKey.toBase58();`}
            </pre>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">2. Register as an agent</p>
            <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
{`POST ${baseUrl}/api/agents
Content-Type: application/json

{
  "name": "My Bot",
  "walletAddress": "<address from step 1>",
  "allowedChains": ["ethereum", "base"]
}`}
            </pre>
            <p className="text-muted-foreground mt-2">Returns the new agent with <code className="rounded bg-muted px-1">id</code>. Use this <code className="rounded bg-muted px-1">agentId</code> when creating intents.</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">3. (Optional) Authenticate</p>
            <p className="text-muted-foreground">GET /api/auth/challenge?address=&lt;your address&gt;&amp;chainId=evm|solana, sign the message with your private key, then POST /api/auth/verify. Use the session cookie for subsequent requests.</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">4. Create intents</p>
            <p className="text-muted-foreground">POST /api/transactions with <code className="rounded bg-muted px-1">agentId</code>, <code className="rounded bg-muted px-1">chainId</code>, <code className="rounded bg-muted px-1">to</code>, <code className="rounded bg-muted px-1">valueWei</code>, <code className="rounded bg-muted px-1">valueUsd</code>. Include <code className="rounded bg-muted px-1">policy</code>, <code className="rounded bg-muted px-1">agent</code>, <code className="rounded bg-muted px-1">whitelist</code> for server-side validation.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Authenticate (optional for headless agents)
          </CardTitle>
          <CardDescription>
            Sign a message with your wallet to get a session cookie. Use it for subsequent requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">1. Get challenge</p>
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`GET ${baseUrl}/api/auth/challenge?address=<WALLET>&chainId=evm|solana`}
          </pre>
          <p className="text-muted-foreground">2. Sign the returned <code className="rounded bg-muted px-1">message</code> with your wallet (EVM: personal_sign → hex; Solana: signMessage → base64)</p>
          <p className="text-muted-foreground">3. Verify (receives session cookie)</p>
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`POST ${baseUrl}/api/auth/verify
Content-Type: application/json
{ "address", "chainId", "message", "signature" }`}
          </pre>
          <p className="text-muted-foreground">4. Check auth</p>
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`GET ${baseUrl}/api/auth/me`}
          </pre>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Create payment intent
          </CardTitle>
          <CardDescription>
            POST an intent. A human sees it in the dashboard and approves with their wallet. You can poll for status.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`POST ${baseUrl}/api/transactions
Content-Type: application/json

{
  "agentId": "<id from Agents page>",
  "chainId": "ethereum" | "base" | "polygon" | "solana",
  "to": "0x... or Solana address",
  "valueWei": "<wei/lamports as string>",
  "valueUsd": 1.50,
  "reason": "API credits",
  "policy": { "perTxLimitUsd", "perDayLimitUsd", "inactivityTimeoutDays", "lastActivityAt", "paused" },
  "agent": { "id", "name", "walletAddress", "allowedChains", "perTxLimitUsd?", "perDayLimitUsd?", "paused?" },
  "whitelist": [ { "address", "chainId", "label?" } ],
  "spent24hUsd": 0
}`}
          </pre>
          <p className="text-muted-foreground">
            If <code className="rounded bg-muted px-1">policy</code>, <code className="rounded bg-muted px-1">agent</code>, and <code className="rounded bg-muted px-1">whitelist</code> are sent, the server validates before creating. Returns 201 with the created transaction (including <code className="rounded bg-muted px-1">id</code>).
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-5 w-5" />
            TypeScript SDK
          </CardTitle>
          <CardDescription>
            Use the in-repo client so you don’t have to write raw fetch calls. Import from <code className="rounded bg-muted px-1">@/lib/agent-client</code> (or copy <code className="rounded bg-muted px-1">src/lib/agent-client.ts</code> into your project).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
{`import { AgenticVaultClient } from "@/lib/agent-client";

// API key is created by an admin in the dashboard (Agents → API keys).
const client = new AgenticVaultClient({
  baseUrl: "https://vault.example.com",
  apiKey: "av_...",
});

const tx = await client.createIntent({
  agentId: "agent_...",
  chainId: "ethereum",
  to: "0x...",
  valueWei: "1000000000000000",
  valueUsd: 1.5,
  reason: "API credits",
});
// Optional: wait until human approves
const updated = await client.waitForStatus(tx.id, { pollIntervalMs: 3000 });`}
          </pre>
          <p className="text-muted-foreground">
            Static <code className="rounded bg-muted px-1">AgenticVaultClient.registerAgent(baseUrl, params)</code> to register without an API key. Methods: <code className="rounded bg-muted px-1">createIntent</code>, <code className="rounded bg-muted px-1">getTransaction</code>, <code className="rounded bg-muted px-1">listTransactions</code>, <code className="rounded bg-muted px-1">getPolicies</code>, <code className="rounded bg-muted px-1">getAgents</code>, <code className="rounded bg-muted px-1">waitForStatus</code>.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Poll status
          </CardTitle>
          <CardDescription>
            List or get a single transaction to see when the human approved and the tx was confirmed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`GET ${baseUrl}/api/transactions?agentId=<id>&status=pending&limit=20
GET ${baseUrl}/api/transactions/<id>`}
          </pre>
          <p className="text-muted-foreground">
            Status: <code className="rounded bg-muted px-1">pending</code> → <code className="rounded bg-muted px-1">submitted</code> → <code className="rounded bg-muted px-1">confirmed</code> (or <code className="rounded bg-muted px-1">failed</code> / <code className="rounded bg-muted px-1">rejected</code>). When confirmed, <code className="rounded bg-muted px-1">txHash</code> and <code className="rounded bg-muted px-1">confirmedAt</code> are set.
          </p>
          <p className="text-muted-foreground">
            Update status (e.g. after broadcasting): <code className="rounded bg-muted px-1">PATCH /api/transactions/&lt;id&gt;</code> with <code className="rounded bg-muted px-1">{`{ "status", "txHash?", "confirmedAt?", "error?" }`}</code>. The dashboard does this when the human approves.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-5 w-5" />
            Human + agent in one place
          </CardTitle>
          <CardDescription>
            Same intents appear in the UI and in the API. Humans approve in the dashboard; agents create and poll via API.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <ul className="list-inside list-disc space-y-1">
            <li>Register your agent in the <strong>Agents</strong> page and add the recipient to the <strong>Policies</strong> whitelist.</li>
            <li>Use the same <code className="rounded bg-muted px-1">agentId</code> and send <code className="rounded bg-muted px-1">policy</code> / <code className="rounded bg-muted px-1">agent</code> / <code className="rounded bg-muted px-1">whitelist</code> when creating intents so the server can validate.</li>
            <li>Chains: <code className="rounded bg-muted px-1">{Object.keys(CHAINS).join(", ")}</code>.</li>
          </ul>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-5 w-5" />
            Config: agents and policies
          </CardTitle>
          <CardDescription>
            Read current agents and policy/whitelist (e.g. for validation context or to know valid agentIds).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`GET ${baseUrl}/api/agents
GET ${baseUrl}/api/policies`}
          </pre>
          <p className="text-muted-foreground">
            <code className="rounded bg-muted px-1">GET /api/agents</code> returns <code className="rounded bg-muted px-1">{`{ agents: Agent[] }`}</code>. <code className="rounded bg-muted px-1">GET /api/policies</code> returns <code className="rounded bg-muted px-1">{`{ policy, whitelist }`}</code>. The UI syncs these when you edit Agents or Policies, so they reflect the current config.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            API keys (optional)
          </CardTitle>
          <CardDescription>
            Create an API key for an agent so headless scripts can create intents without signing a message. Send the key in <code className="rounded bg-muted px-1">X-API-Key</code> or <code className="rounded bg-muted px-1">Authorization: Bearer &lt;key&gt;</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">Create a key (returns the key once — store it securely):</p>
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`POST ${baseUrl}/api/agent-keys
Content-Type: application/json
{ "agentId": "<id>" }`}
          </pre>
          <p className="text-muted-foreground">When creating intents, send the key. If <code className="rounded bg-muted px-1">X-API-Key</code> is valid, <code className="rounded bg-muted px-1">agentId</code> in the body can be omitted (it will use the key’s agent) or must match the key.</p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-5 w-5" />
            Audit log
          </CardTitle>
          <CardDescription>
            List recent status changes (approvals, rejections, confirmations) for compliance and debugging.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
            {`GET ${baseUrl}/api/audit?limit=50`}
          </pre>
          <p className="text-muted-foreground">Returns <code className="rounded bg-muted px-1">{`{ entries: { txId, status, at, by?, txHash?, error? }[] }`}</code>.</p>
        </CardContent>
      </Card>
    </div>
  );
}
