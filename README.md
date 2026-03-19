# AgenticVault

**Agentic spending monitor and authorizer**: agents (or scripts) request payments; humans approve with their wallet; guardrails enforce limits and whitelists. Supports **EVM** (Ethereum, Base, Polygon) and **Solana**. Ledger-secured.

**Shipping for review?** See [REVIEWERS.md](REVIEWERS.md) — alpha-ready for feedback; set expectations on data storage and mainnet risk.

**Build audit & roadmap:** [docs/BUILD_AUDIT.md](docs/BUILD_AUDIT.md) · **Verify:** `npm run verify` · **Smoke (server running):** `npm run smoke`

## Run locally

```bash
npm install
npm run dev
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)** (or `http://localhost:3000`).

### Dev server won’t start?

1. **Node 22+** — `node -v` should be ≥ 22 (`engines` in `package.json`).
2. **`uv_interface_addresses` / network error** — The default dev script binds to `127.0.0.1` so Next.js does not scan all network interfaces (some VPNs / macOS setups crash on that). If you still see errors, run:
   ```bash
   npm run dev:node
   ```
3. **`npm` / proto permission errors** — Run Next directly:
   ```bash
   npm run dev:node
   ```
   or `./node_modules/.bin/next dev -H 127.0.0.1`
4. **Phone / other device on your LAN** — Use `npm run dev:lan` then open `http://<your-lan-ip>:3000` (may fail on the same machines that need `127.0.0.1`; try disconnecting VPN briefly).
5. **Port in use** — `PORT=3001 npm run dev`

## Build and run (production)

```bash
npm run build
npm run start
```

Runs the standalone server (Node 22) on port 8080. Set `HOSTNAME=0.0.0.0` when deploying so the app listens on all interfaces (e.g. for health checks).

## Environment

Copy [.env.example](.env.example) to `.env` and set as needed.

| Variable | Required | Description |
|----------|----------|-------------|
| `HOSTNAME` | For deploy | `0.0.0.0` so the app listens on all interfaces (port 8080). |
| `PORT` | For deploy | `8080` (SecForge / health checks). |
| `OPENAI_API_KEY` | If using AI features | Secret for SecForge; leave empty if unused. |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | **Production** | [WalletConnect](https://cloud.walletconnect.com) project ID. Required for WalletConnect in production; optional for local dev. |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Optional | Solana RPC endpoint (default: mainnet-beta public). |
| `NEXT_PUBLIC_*_RPC_URL` | Optional | Custom RPC URLs for Ethereum, Base, Polygon. |
| `DATA_DIR` | Optional | Directory for persisted JSON (transactions, agents, policies, statement). Default: `.data` in process cwd. |
| `READ_API_SECRET` | **Recommended (prod)** | When set, `GET` on transactions, agents, and audit requires a signed-in session, valid `X-API-Key`, or header `X-Read-Secret: <same value>`. Leave unset for fully open reads (local dev). |

Secrets (e.g. `OPENAI_API_KEY`) are not used by the core app; configure them in your deployment (e.g. SecForge) if required. Data is persisted to the filesystem (see `DATA_DIR`); ensure the app has write access to that directory in production.

### Production: wallets and Ledger

- **WalletConnect:** For production, set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a real [WalletConnect Cloud](https://cloud.walletconnect.com) project ID. The placeholder works for local dev only.
- **Ledger:** Connect Ledger via the **Ledger extension** (browser) or **Ledger Live** (injected). EVM: choose the generic "Injected" or "Ledger" option in the connect dropdown. Solana: use the Solana wallet list (Phantom, Solflare, **Ledger**). Your keys never leave the device.
- **Humans** connect in the app (Settings or header) to approve payments. **Agents** use the API only (no browser); they can register with a programmatic wallet and create intents. See [Agent API](#agent-api) and the in-app **Agent API** page (`/developers`).

## Agent API

Agents can create payment intents and poll for approval status via HTTP. Full reference:

- In the app: **[Agent API](/developers)** (when running: `http://localhost:3000/developers`).

Endpoints used by agents:

- **Register:** `POST /api/agents` — register with any wallet address (e.g. from a keypair the agent generates). Agents can create a wallet (generate keypair) and register in one flow; see **Agent API** in the app for the full onboarding steps.
- **Auth (optional):** `GET /api/auth/challenge`, `POST /api/auth/verify`, `GET /api/auth/me`
- **Intents:** `POST /api/transactions` (create), `GET /api/transactions` (list, poll), `GET /api/transactions/[id]`, `PATCH /api/transactions/[id]`
- **Config:** `GET /api/agents`, `GET /api/policies` (read agents and policy/whitelist for validation context)
- **API keys:** `POST /api/agent-keys` (body: `{ agentId }`) — create a key for an agent; send as `X-API-Key` or `Authorization: Bearer <key>` when creating intents.
- **Audit:** `GET /api/audit?limit=50` — list recent status changes (approvals, rejections, confirmations).

## Pushing to GitHub

1. Create a new repository on GitHub (e.g. **Agentic Vault**).
2. In the project root:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AgenticVault"
   git remote add origin https://github.com/YOUR_ORG/agentic-vault.git
   git branch -M main
   git push -u origin main
   ```
   Or with [GitHub CLI](https://cli.github.com): `gh auth login`, then `gh repo create agentic-vault --private --source=. --push`.

3. Do not commit `.data/` or `.env` (they are in `.gitignore`).

## HTTPS and CORS (production)

- **HTTPS:** Run the app behind a reverse proxy (e.g. nginx, Caddy, or your host’s TLS termination). Set the app’s `HOSTNAME` and `PORT` as needed; the proxy listens on 443 and forwards to the app.
- **CORS:** If you call the API from another origin (e.g. a separate frontend or a mobile app), configure CORS in Next.js (e.g. in `next.config.ts` or via middleware) to allow your frontend’s origin. By default, same-origin requests (app and API on the same host) do not require CORS.

## Production checklist

Before going live:

- [ ] Set `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` to a real [WalletConnect Cloud](https://cloud.walletconnect.com) project ID (no placeholder).
- [ ] Set `HOSTNAME=0.0.0.0` and `PORT=8080` in the deploy environment.
- [ ] Ensure `DATA_DIR` (or the default `.data` in cwd) is writable so transactions, agents, policies, and statement persist.
- [ ] Test: connect wallet (and Ledger if used), create an agent, create an intent, approve it, and confirm it shows as confirmed.

## Stack

Next.js 15, React 19, TypeScript, Tailwind CSS. Wallets: wagmi (MetaMask, Rabby, Phantom EVM, Ledger, WalletConnect) and Solana adapter (Phantom, Solflare, Ledger). State: Zustand. Deploy: [.secforge.yaml](.secforge.yaml) (standalone build, health at `/health` → `/api/health`).

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — server as source of truth, guardrails, auth, transaction flow.
