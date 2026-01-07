"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { WalletSelectionModal } from "@/components/ui/WalletSelectionModal";
import { formatShortHash } from "@/lib/utils";
import { getMovementWallet } from "@/lib/movement/wallet";

type PrivyConnectButtonProps = {
  className?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  showDisconnect?: boolean;
  showWallet?: boolean;
};

export function PrivyConnectButton({
  className,
  variant = "default",
  size = "sm",
  showDisconnect = false,
  showWallet = false,
}: PrivyConnectButtonProps) {
  const { ready, authenticated, logout, user } = usePrivy();
  const { connected, account, disconnect } = useWallet();
  const movementWallet = getMovementWallet(user);
  const privyAddress = movementWallet?.address ?? null;
  const nativeAddress = account?.address?.toString() ?? null;
  const isPrivyWallet = authenticated && Boolean(privyAddress);
  const isNativeWallet = connected && !isPrivyWallet && Boolean(nativeAddress);
  const walletAddress = isPrivyWallet ? privyAddress : nativeAddress;
  const needsWalletSetup = authenticated && !privyAddress && !isNativeWallet;
  const isConnecting = !isPrivyWallet && !isNativeWallet;

  if (!ready && isConnecting) {
    return (
      <Button className={className} size={size} variant="outline" disabled>
        <span
          className="mr-2 inline-flex h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600 dark:border-white/30 dark:border-t-white"
          aria-hidden
        />
        <span>Loading</span>
      </Button>
    );
  }

  if (isConnecting || needsWalletSetup) {
    const label = needsWalletSetup ? "Create Movement wallet" : "Connect wallet";
    return (
      <WalletSelectionModal>
        <Button className={className} size={size} variant={variant}>
          {label}
        </Button>
      </WalletSelectionModal>
    );
  }

  if (showDisconnect) {
    return (
      <Button
        className={className}
        size={size}
        variant="outline"
        onClick={() => {
          if (authenticated) {
            void logout();
          }
          if (connected) {
            void disconnect();
          }
        }}
      >
        Disconnect
      </Button>
    );
  }

  return (
    <Button className={className} size={size} variant="secondary" disabled>
      {showWallet && walletAddress ? formatShortHash(walletAddress) : "Connected"}
    </Button>
  );
}
