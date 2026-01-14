"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import WalletGateSkeleton from "@/components/feedback/WalletGateSkeleton";
import { usePrivy } from "@privy-io/react-auth";
import { PrivyConnectButton } from "@/components/ui/PrivyConnectButton";
import { movementConfig, explorerAccountUrl } from "@/lib/movement/config";
import { useUser } from "@/app/context/user";
import { formatShortHash, getYouTubeVideoId } from "@/lib/utils";

type StartWizardProps = {
  demoVideoUrl?: string | null;
};

export default function StartWizard({ demoVideoUrl }: StartWizardProps) {
  const { ready, authenticated } = usePrivy();
  const userContext = useUser();
  const walletAddress = userContext?.walletAddress ?? null;
  const demoVideoId = demoVideoUrl ? getYouTubeVideoId(demoVideoUrl) : null;
  const demoEmbedUrl = demoVideoId
    ? `https://www.youtube.com/embed/${demoVideoId}?rel=0`
    : null;

  if (!ready) {
    return <WalletGateSkeleton cards={3} />;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Start on Movement Testnet</h1>
        <p className="text-sm text-muted-foreground">
          Connect with Privy or a native wallet, then fund it with testnet MOVE to begin.
        </p>
      </div>

      {demoVideoUrl ? (
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-[color:var(--brand-accent-soft)] via-white to-white shadow-sm dark:from-[rgba(246,157,4,0.16)] dark:via-black dark:to-black">
          <div className="pointer-events-none absolute -right-16 top-0 h-40 w-40 rounded-full bg-[color:var(--brand-accent-soft)] blur-3xl" />
          <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr]">
            <div className="space-y-3">
              <Badge variant="warning">Demo walkthrough</Badge>
              <h2 className="text-xl font-semibold">See LoomClip in action</h2>
              <p className="text-sm text-muted-foreground">
                Watch a quick walkthrough of onboarding, boosts, sponsorships, and on-chain
                activity so you can explore with confidence.
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>3 min</span>
                <span>•</span>
                <span>Start → Sponsor → Activity</span>
              </div>
              <Button asChild variant="outline">
                <a href={demoVideoUrl} target="_blank" rel="noreferrer">
                  Watch the demo
                </a>
              </Button>
            </div>
            <div className="relative">
              <div className="aspect-video overflow-hidden rounded-2xl border border-border/60 bg-black shadow-lg">
                {demoEmbedUrl ? (
                  <iframe
                    className="h-full w-full"
                    src={demoEmbedUrl}
                    title="LoomClip demo video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-white/70">
                    Demo video unavailable.
                  </div>
                )}
              </div>
              <div className="pointer-events-none absolute -bottom-3 left-6 hidden items-center rounded-full border border-border/60 bg-white/90 px-3 py-1 text-xs text-muted-foreground shadow-sm dark:bg-black/70 sm:flex">
                Project walkthrough
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>1. Connect a wallet</CardTitle>
              <CardDescription>
                Choose Privy social login or a native Aptos wallet.
              </CardDescription>
            </div>
            <Badge variant={authenticated ? "success" : "warning"}>
              {authenticated ? "Signed in" : "Not signed in"}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <div className="text-muted-foreground">Wallet</div>
              <div className="font-mono">
                {walletAddress ? formatShortHash(walletAddress) : "—"}
              </div>
            </div>
            <PrivyConnectButton showDisconnect showWallet />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>2. Confirm Movement wallet</CardTitle>
              <CardDescription>Ensure your Movement wallet is ready.</CardDescription>
            </div>
            <Badge variant={walletAddress ? "success" : "warning"}>
              {walletAddress ? "Ready" : "Not created"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Chain ID</span>
              <span>{movementConfig.chainId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Fullnode</span>
              <span className="truncate max-w-[240px] sm:max-w-none">
                {movementConfig.fullnodeUrl}
              </span>
            </div>
            {walletAddress && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Explorer</span>
                <Link
                  className="underline underline-offset-2"
                  href={explorerAccountUrl(walletAddress)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View account
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. Fund your wallet</CardTitle>
            <CardDescription>Use the Movement faucet to receive testnet MOVE.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link href={movementConfig.faucetUrl} target="_blank" rel="noreferrer">
                Faucet API
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href={movementConfig.faucetUiUrl} target="_blank" rel="noreferrer">
                Faucet UI
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
