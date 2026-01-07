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
import { formatShortHash } from "@/lib/utils";

export default function StartWizard() {
  const { ready, authenticated } = usePrivy();
  const userContext = useUser();
  const walletAddress = userContext?.walletAddress ?? null;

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
