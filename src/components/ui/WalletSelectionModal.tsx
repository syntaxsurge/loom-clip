"use client";

import { useMemo, useState } from "react";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import type { NetworkInfo } from "@aptos-labs/wallet-adapter-core";
import { useLogin, usePrivy } from "@privy-io/react-auth";
import { useCreateWallet } from "@privy-io/react-auth/extended-chains";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useUser } from "@/app/context/user";
import { movementConfig } from "@/lib/movement/config";
import { createMovementWallet, getMovementWallet } from "@/lib/movement/wallet";

type WalletSelectionModalProps = {
  children: React.ReactNode;
};

const preferredWallets = ["Nightly", "Petra", "Pontem Wallet"] as const;

export function WalletSelectionModal({ children }: WalletSelectionModalProps) {
  const [open, setOpen] = useState(false);
  const [isCreatingWallet, setIsCreatingWallet] = useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const userContext = useUser();
  const { wallets, connect } = useWallet();
  const { ready, authenticated, user } = usePrivy();
  const { createWallet } = useCreateWallet();

  const movementWallet = getMovementWallet(user);

  const filteredWallets = useMemo(() => {
    const unique = new Map<string, (typeof wallets)[number]>();
    for (const wallet of wallets) {
      if (!preferredWallets.includes(wallet.name as (typeof preferredWallets)[number])) {
        continue;
      }
      if (!unique.has(wallet.name)) {
        unique.set(wallet.name, wallet);
      }
    }
    return Array.from(unique.values()).sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      if (aName.includes("nightly")) return -1;
      if (bName.includes("nightly")) return 1;
      return aName.localeCompare(bName);
    });
  }, [wallets]);

  const handleWalletSelect = async (walletName: string) => {
    if (isConnectingWallet) return;
    setIsConnectingWallet(true);
    try {
      const selectedWallet = wallets.find((wallet) => wallet.name === walletName);
      if (selectedWallet?.features?.["aptos:connect"]) {
        const networkInfo = {
          chainId: movementConfig.chainId,
          name: "custom" as const,
          url: movementConfig.fullnodeUrl,
        } as unknown as NetworkInfo;

        try {
          const result = await selectedWallet.features["aptos:connect"].connect(
            false,
            networkInfo,
          );
          const status = typeof result?.status === "string" ? result.status.toLowerCase() : "";
          if (status === "approved") {
            await connect(walletName);
            setOpen(false);
            return;
          }
        } catch {
          // Fall back to adapter connect below.
        }
      }

      await connect(walletName);
      setOpen(false);
    } finally {
      setIsConnectingWallet(false);
    }
  };

  const handleWalletCreation = async (walletUser: typeof user) => {
    setIsCreatingWallet(true);
    try {
      if (!walletUser) return null;
      const created = await createMovementWallet(walletUser, createWallet);
      const address = created?.address ?? movementWallet?.address ?? null;
      if (address) {
        await userContext?.refreshProfile(address);
      }
      setOpen(false);
      return created;
    } finally {
      setIsCreatingWallet(false);
    }
  };

  const { login } = useLogin({
    onComplete: async ({ user: loginUser }) => {
      await handleWalletCreation(loginUser);
    },
    onError: () => {
      setIsCreatingWallet(false);
    },
  });

  const handlePrivyLogin = async () => {
    if (!ready) return;
    setIsCreatingWallet(true);
    try {
      if (!authenticated) {
        await login({
          loginMethods: ["email", "google", "twitter", "discord", "github"],
          prefill: { type: "email", value: "" },
          disableSignup: false,
        });
        return;
      }

      await handleWalletCreation(user);
    } finally {
      setIsCreatingWallet(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Wallet</DialogTitle>
          <DialogDescription>
            Choose a wallet to connect to Movement Network
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/10 p-4">
            <div className="text-center">
              <h3 className="text-lg font-semibold">Login with Privy</h3>
              <p className="text-xs text-muted-foreground">
                Secure social login with automatic wallet creation
              </p>
            </div>
            <Button
              variant="default"
              className="h-12 w-full justify-center bg-[image:var(--brand-gradient)] text-[color:var(--brand-ink)]"
              onClick={() => void handlePrivyLogin()}
              disabled={!ready || isCreatingWallet}
            >
              {isCreatingWallet ? "Setting up wallet..." : "Continue with Privy"}
            </Button>

            {authenticated && (
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-center">
                  Authenticated as{" "}
                  <span className="font-semibold">
                    {user?.email?.address ?? user?.phone?.number ?? "Privy user"}
                  </span>
                </div>
                {movementWallet ? (
                  <div className="rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-center">
                    Movement wallet ready.
                  </div>
                ) : (
                  <div className="rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-center">
                    Movement wallet not created yet.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative my-2">
            <Separator />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-background px-2 text-[10px] uppercase text-muted-foreground">
                Or
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-center">
              <h3 className="text-sm font-semibold">Connect Native Wallet</h3>
              <p className="text-xs text-muted-foreground">
                Use your existing Aptos wallet
              </p>
            </div>
            <div className="space-y-2">
              {filteredWallets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/60 px-4 py-6 text-center text-xs text-muted-foreground">
                  No wallets detected. Install Nightly, Petra, or Pontem to
                  continue.
                </div>
              ) : (
                filteredWallets.map((wallet) => (
                  <Button
                    key={wallet.name}
                    variant="outline"
                    className="h-12 w-full justify-start"
                    onClick={() => void handleWalletSelect(wallet.name)}
                    disabled={isConnectingWallet}
                  >
                    <span className="flex items-center gap-3">
                      {wallet.icon ? (
                        <img
                          src={wallet.icon}
                          alt={wallet.name}
                          className="h-6 w-6 rounded"
                        />
                      ) : null}
                      <span className="font-medium">{wallet.name}</span>
                    </span>
                  </Button>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
