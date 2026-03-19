# AgenticVault — End-to-end build audit & roadmap

**Date:** March 2026 · **Scope:** API surface, auth, data, deploy, gaps vs roadmap.

---

## 1. Build & quality gates

| Check | Command | Notes |
|-------|---------|--------|
| Production build | `npm run verify` or `node ./node_modules/next/dist/bin/next build` | Use `verify` if `npm` shim fails (proto). |
| Lint | `node ./node_modules/next/dist/bin/next lint` | |
| Dev | `npm run dev` | Binds `127.0.0.1` to avoid macOS/VPN `networkInterfaces` crash. |

---

## 2. API route matrix

| Route | Method | Auth today | Risk if public |
|-------|--------|------------|----------------|
| `/api/health` | GET | None | Low |
| `/api/auth/challenge` | GET | None | Low (needed for sign-in) |
| `/api/auth/verify` | POST | None | Low (signature proves address) |
| `/api/auth/me` | GET | Session cookie | Low |
| `/api/statement` | GET | None | Low (public copy) |
| `/api/statement` | POST | **Admin** | OK |
| `/api/policies` | GET | None | Medium (exposes limits & whitelist) |
| `/api/policies` | PATCH/PUT | **Admin** | OK |
| `/api/agents` | GET | Optional **READ_API_SECRET** † | High (IDs, wallets) |
| `/api/agents` | POST | None | Medium (spam agents) |
| `/api/agents/[id]` | GET | Optional **READ_API_SECRET** † | High |
| `/api/agents/[id]` | PATCH/DELETE | **Admin** | OK |
| `/api/agent-keys` | GET/POST | **Admin** | OK |
| `/api/agent-keys/[id]` | DELETE | **Admin** | OK |
| `/api/admins` | GET/PATCH | **Admin** | OK |
| `/api/transactions` | GET | Optional **READ_API_SECRET** † | High |
| `/api/transactions` | POST | API key or open body agentId †† | Rate limited |
| `/api/transactions/[id]` | GET | Optional **READ_API_SECRET** † | High |
| `/api/transactions/[id]` | PATCH | Session or API key | OK |
| `/api/audit` | GET | Optional **READ_API_SECRET** † | Medium |

† When `READ_API_SECRET` is **unset**, behavior is unchanged (open). When **set**, caller needs **session cookie**, **valid `X-API-Key`**, or header **`X-Read-Secret: <value>`**.

†† Creating intents without API key still allowed if body matches server validation when policy/agent/whitelist sent; prefer API keys in production.

---

## 3. Data & persistence

| Store | File | Risk |
|-------|------|------|
| Transactions, agents, policies, statement, API keys, audit, admins | JSON under `DATA_DIR` | No concurrent-write safety; backup `DATA_DIR` for prod demos. |

**Roadmap:** SQLite or Postgres for durability and concurrency.

---

## 4. Security summary

| Area | Status |
|------|--------|
| Mutation routes (policies, agents, keys, statement) | Session admin / API patterns as designed |
| Transaction PATCH | Requires auth (session or API key) |
| Read of ledger/agents/audit | Hardened when `READ_API_SECRET` set |
| Rate limit | POST `/api/transactions` per key/IP |
| Webhooks | HTTPS-only URLs |

---

## 5. Roadmap execution status

| Item | Status |
|------|--------|
| Audit UI | Done |
| API key list/revoke | Done |
| Roles admin/viewer | Done |
| Empty states | Done |
| Mobile layout | Done |
| Webhooks | Done |
| Rate limiting | Done |
| Auth on mutations | Done |
| TypeScript agent client | Done |
| Dev server localhost fix | Done |
| Reviewers doc | Done |
| **Optional read lock (`READ_API_SECRET`)** | Done (this audit) |
| **Verify script** | Done (`npm run verify`) |
| **Smoke E2E** | Done (`npm run smoke` with server up; optional `READ_API_SECRET`) |
| SQLite / Postgres | Not started |
| POST /api/agents spam control | Optional `REGISTER_SECRET` — future |
| E2E Playwright | Optional — future |
| Relayer / backend signer | Future |

---

## 6. Pre-deploy checklist

1. `npm run verify` passes.
2. Set `READ_API_SECRET` on any internet-facing instance unless intentionally fully open.
3. `DATA_DIR` on persistent volume.
4. Real WalletConnect project ID for mobile wallets.
5. Share [REVIEWERS.md](../REVIEWERS.md) with alpha testers.
