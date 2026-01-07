# LoomClip

LoomClip is a creator-first short video platform on Movement testnet where fans sponsor and boost clips with MOVE. This repository contains the Next.js 15 App Router frontend, Convex data layer, and Movement integration using the Aptos TypeScript SDK with Privy embedded wallets.

## Links

- Live demo: https://loomclip.com/
- Demo video: https://loomclip.com/demo-video
- Code: https://github.com/syntaxsurge/loom-clip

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
