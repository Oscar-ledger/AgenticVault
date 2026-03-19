# AgenticVault — alpha review

You can **share this build for feedback** today. Treat it as an **alpha / demo**: good for product and UX review, not for holding real funds at scale yet.

## What reviewers should try

1. **Open the app** (URL your team provides).
2. **Connect a wallet** (MetaMask, Rabby, etc.) and **sign in**.
3. **Dashboard** — spending overview, statement.
4. **Policies** — set limits, add a **whitelist** address (required before approving to that recipient).
5. **Agents** — register an agent, create an **API key** (`av_...`).
6. **Transactions** — create a manual payment request **or** have someone run the API/script to create a pending intent → **Approve** and sign in the wallet.
7. **Audit** — see approval history.
8. **Settings** — optional: set **Admin list** so only listed addresses can change policies/agents (everyone else is a **viewer** who can still approve).

## What to tell reviewers (expectations)

| Topic | Note |
|-------|------|
| **Data** | Stored on the server in JSON files (`.data/` by default). Fine for demos; not multi-tenant production scale. |
| **Security** | Mutations require auth (session or API key). GET APIs are largely open — OK for a closed review URL; lock down before public launch. |
| **Money** | Approving sends a **real on-chain transaction** from the connected wallet if they use mainnet and real addresses. Recommend **testnets** or tiny amounts for review. |
| **WalletConnect** | Production-quality mobile links need a real [WalletConnect Cloud](https://cloud.walletconnect.com) project ID in env. |

## How your team can host a review build

- **Easiest:** Deploy to Vercel / Railway / Fly.io / any Node host with `npm run build` + `npm run start` (or the project’s standalone flow), set `DATA_DIR` to a persistent volume if you want data to survive restarts.
- **Share one URL** + optional password at the reverse proxy if you want a gated preview.

## Feedback we’re looking for

- Human flow: clarity of approve/reject, policies, whitelist friction.
- Agent flow: API docs (`/developers`), API keys, webhooks if they try them.
- Roles: admin vs viewer — is the split right?
- Bugs, copy, and “would not use this because…”

---

**Bottom line:** Yes — ship for review with the caveats above. Collect feedback; then prioritize database, tighter API auth, and production hardening before a public launch.
