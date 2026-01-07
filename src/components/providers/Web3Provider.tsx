"use client";

import { useState } from "react";
import { AptosWalletAdapterProvider } from "@aptos-labs/wallet-adapter-react";
import { Network } from "@aptos-labs/ts-sdk";
import { PrivyProvider, type PrivyClientConfig } from "@privy-io/react-auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { requirePublicEnv } from "@/lib/env/public";
import { movementConfig } from "@/lib/movement/config";

const privyConfig = {
  loginMethods: ["email", "google", "twitter", "discord", "github"],
  appearance: {
    showWalletLoginFirst: false,
  },
} satisfies PrivyClientConfig;

const aptosNetwork =
  movementConfig.chainId === 126 ? Network.MAINNET : Network.TESTNET;
const aptosWallets = ["Nightly", "Petra", "Pontem Wallet"] as const;

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const privyAppId = requirePublicEnv(
    process.env.NEXT_PUBLIC_PRIVY_APP_ID,
    "NEXT_PUBLIC_PRIVY_APP_ID",
  );

  return (
    <AptosWalletAdapterProvider
      autoConnect
      optInWallets={aptosWallets}
      dappConfig={{ network: aptosNetwork }}
      onError={(error) => {
        console.error("Wallet error:", error);
      }}
    >
      <PrivyProvider appId={privyAppId} config={privyConfig}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </PrivyProvider>
    </AptosWalletAdapterProvider>
  );
}
