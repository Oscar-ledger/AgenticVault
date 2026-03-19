# AgenticVault — Architecture

## Overview

AgenticVault is a single Next.js app. The **server** is the source of truth for transactions (and optionally agents/policies when using the API). The UI and external agents both talk to the same API.

## Data flow

```mermaid
sequenceDiagram
  participant Agent
  participant API
  participant UI
  participant Wallet
  Agent->>API: POST /api/transactions (intent)
  API->>API: optional validation
  API-->>Agent: 201 + tx id
  UI->>API: GET /api/transactions
  UI->>UI: show pending, user clicks Approve
  UI->>Wallet: sign + send
  UI->>API: PATCH status/txHash/confirmedAt
  UI->>UI: dispatch agenticvault:tx-updated
  Agent->>API: GET /api/transactions?status=... (poll)
```

- **Agents** create intents via `POST /api/transactions`. They can send `policy`, `agent`, and `whitelist` in the body so the server validates before creating.
- **UI** fetches transactions from the API, shows pending items, and lets a human approve with their wallet. After signing and broadcasting, the UI calls `PATCH /api/transactions/[id]` and dispatches `agenticvault:tx-updated` so other tabs/views refetch.
- **Agents** poll `GET /api/transactions` (or `GET /api/transactions/[id]`) to see status (`pending` → `submitted` → `confirmed` or `failed`/`rejected`).

## Server as source of truth

- **Transactions:** Stored in [src/lib/server-tx-store.ts](src/lib/server-tx-store.ts), persisted to JSON under `DATA_DIR` (default `.data/`). API: [src/app/api/transactions/](src/app/api/transactions/).
- **Agentic statement:** Stored in [src/lib/server-statement.ts](src/lib/server-statement.ts), persisted to JSON. API: `GET/POST /api/statement`.
- **Agents and policies:** Server-side stores in [src/lib/server-agents.ts](src/lib/server-agents.ts) and [src/lib/server-policies.ts](src/lib/server-policies.ts), persisted to JSON. Exposed as `GET /api/agents` and `GET /api/policies`; UI syncs when you edit Agents or Policies.

## Guardrails

[src/lib/guardrails.ts](src/lib/guardrails.ts) validates a proposed transaction before a wallet is prompted:

- **Per-tx limit** (global and per-agent override)
- **Per-day rolling limit** (24h window)
- **Recipient whitelist** (per chain)
- **Chain allowlist** (per agent)
- **Inactivity timeout** (auto-pause agent after N days)
- **Global and per-agent pause**

Validation runs when the UI is about to approve (using local policy/agent/whitelist) or when an agent sends `policy`/`agent`/`whitelist` in `POST /api/transactions`.

## Auth

Wallet-based auth for humans and headless agents:

- **Challenge:** `GET /api/auth/challenge?address=&chainId=evm|solana`
- **Verify:** `POST /api/auth/verify` with signed message → session cookie
- **Me:** `GET /api/auth/me` (includes `role`: `admin` | `viewer` when admin list is non-empty)
- **Admin vs viewer:** Policies, agents (mutate), API keys, statement POST require **admin**. Viewers can approve transactions. See [docs/BUILD_AUDIT.md](docs/BUILD_AUDIT.md).
- **READ_API_SECRET:** If set, `GET` on transactions, agents, and audit requires session cookie, valid `X-API-Key`, or `X-Read-Secret` header. Agents polling must send `X-API-Key`.

EVM uses viem; Solana uses `@noble/curves`.

## Deployment

- **Build:** `npm run build` produces `.next/standalone` (see [.secforge.yaml](.secforge.yaml)).
- **Runtime:** Node 22, `node .next/standalone/server.js`, port 8080.
- **Health:** `/health` rewrites to `/api/health`. Set `HOSTNAME=0.0.0.0` so the app listens on all interfaces.
