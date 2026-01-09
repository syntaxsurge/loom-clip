# LoomClip

LoomClip is a creator-first short video platform on Movement testnet where fans sponsor and boost clips with MOVE. This repository contains the Next.js 15 App Router frontend, Convex data layer, and Movement integration using the Aptos TypeScript SDK with Privy embedded wallets.

[![LoomClip demo](public/images/loom-clip-demo.png)](https://loomclip.com/demo-video)

## Links

- Live demo: https://loomclip.com/
- Demo video: https://loomclip.com/demo-video
- Code: https://github.com/syntaxsurge/loom-clip

## Hackathon Track Fit (M1 Hackathon)

This project targets multiple M1 tracks. The sections below map each track to concrete product surfaces, on-chain flows, and judging criteria.

### Best New DeFi App (Movement / DeFi)

**What to click**
- `/yield` to deposit/withdraw MOVE (vault module when deployed; treasury fallback when unavailable)
- `/sponsor/[postId]` to sponsor a clip with MOVE + campaign terms hash
- `/boost/[creatorId]` to boost a creator with MOVE

**Why it fits**
- **DeFi primitives + transparency:** yield vault positions, on-chain deposits/withdrawals, and receipts with Movement explorer links.
- **Revenue model:** sponsorships calculate a configurable protocol fee (`NEXT_PUBLIC_SPONSOR_PROTOCOL_FEE_BPS`) and record it in receipts for attribution and analytics.
- **Path to mainnet:** protocol fees are designed to route into the Yield vault to fund ecosystem rewards; the UI also enumerates mainnet strategy options for the vault.
- **Deployed/testable:** every flow submits Movement testnet transactions, then surfaces confirmation status in `/activity` and rankings in `/leaderboard`.

### Best Consumer App Built on Movement

**What to click**
- `/` short-form feed, `/following`, `/creators`, `/profile/[id]`, `/post/[postId]/[userId]`
- `/start` onboarding wizard (Privy social login + faucet)
- `/upload` + `/projects` for creator tools (editor + export)

**Why it fits**
- **Daily-use UX:** a TikTok-style feed with follows, likes, comments, and creator profiles backed by Convex.
- **Mobile-first onboarding:** a single onboarding hub to create/connect a wallet and get testnet MOVE before using any on-chain feature.
- **Creator workflow built-in:** upload + in-browser editing/export (Remotion + FFmpeg WASM) so creators can ship clips without leaving the app.
- **Movement-native actions:** boosts, sponsorships, and vault deposits behave like first-class product actions (not “go to a separate dApp” flows).

### Best Gaming App on Movement

**What to click**
- `/leaderboard` to see rankings from confirmed on-chain boosts + sponsorships
- `/boost/[creatorId]` and `/sponsor/[postId]` to influence rankings
- `/activity` to verify actions and confirmations

**Why it fits**
- **Competitive loop:** creators and supporters compete on a public leaderboard based on confirmed Movement activity.
- **Game mechanics grounded on-chain:** boosts/sponsorships produce receipts and explorer links; rankings recompute from confirmed receipts.
- **Incentive design hooks:** the Move workspace includes modules (e.g. `boost_pass`) for achievement-style extensions.

### The People’s Choice

**What to click**
- `/start` to get testnet-ready fast, then `/` to browse clips
- Sponsor or boost directly from the feed’s action rail
- `/contract-addresses` to see treasuries and verify activity on the explorer

**Why it fits**
- **Community-first loop:** short-form content + “support creators” actions that are easy to understand (boost = tip, sponsor = campaign purchase).
- **Fast to try:** faucet links + embedded wallets reduce setup friction; activity pages link directly to Movement explorer for verification.
- **Clear value prop:** creators can earn sponsorships, supporters get public attribution and rankings, and everyone can verify the ledger.

### Best App on Movement Using Privy Wallets

**What to click**
- `/start` to sign in with Privy and create/connect an embedded wallet
- Sponsor/boost/yield flows to sign and submit transactions from the UI

**Why it fits**
- **Embedded wallets used for real transactions:** Privy wallets sign Movement transactions directly in the sponsor/boost/yield flows.
- **Smooth UX for non-crypto users:** social login + embedded wallet creation + faucet handoff, with wallet-gated UI states while connection resolves.
- **Broad compatibility:** also supports native wallets (Nightly, Petra, Pontem) via Aptos Wallet Adapter for users who prefer their existing setup.

## Judge Quickstart (2–3 minutes)

1. Open the live demo: https://loomclip.com/
2. Go to `/start` and connect with Privy (or a native wallet), then use the faucet to fund testnet MOVE.
3. Visit `/` and pick any clip:
   - Click **Sponsor** to send MOVE + log campaign terms.
   - Click **Boost** to support the creator and move leaderboard rankings.
4. Open `/activity` to see confirmation status + explorer links, and `/leaderboard` to see rankings update from confirmed activity.

## Stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- Convex
- Movement Testnet (Move/Aptos)
- Privy embedded wallets

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. Create a local environment file:

```bash
cp .env.example .env.local
```

3. Fill in the required environment variables in `.env.local`:

- Convex deployment + URL
- Privy app ID + secret
- Movement testnet endpoints + treasury addresses

4. Start Convex dev and the web app:

```bash
pnpm convex:dev
pnpm dev
```

## Core Commands

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm lint:fix
pnpm format
pnpm format:code
pnpm typecheck
pnpm convex:dev
pnpm convex:deploy
pnpm convex:redeploy
pnpm convex:reset
pnpm ffmpeg:sync-core
```

## Movement Move Package

Move modules live in `blockchain/`. Publish them with the Movement CLI:

```bash
cd blockchain
movement init --network custom \
  --rest-url https://testnet.movementnetwork.xyz/v1 \
  --faucet-url https://faucet.testnet.movementnetwork.xyz/
movement account import --private-key "$MOVEMENT_PRIVATE_KEY"
movement move publish
```

After publishing, set `NEXT_PUBLIC_MOVEMENT_PACKAGE_ADDRESS` in `.env.local` to the published address shown by the CLI.
