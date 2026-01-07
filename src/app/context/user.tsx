"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import type { User, UserContextTypes } from "@/app/types";
import { convexClient } from "@/lib/convex/client";
import { ensureProfile, getProfile } from "@/lib/convex/functions";
import { getMovementWallet } from "@/lib/movement/wallet";

const UserContext = createContext<UserContextTypes | null>(null);

const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const {
    ready,
    authenticated,
    login,
    logout: privyLogout,
    user: privyUser,
  } = usePrivy();
  const { account, connected, disconnect } = useWallet();
  const movementWallet = getMovementWallet(privyUser);
  const privyWalletAddress = movementWallet?.address ?? null;
  const nativeWalletAddress = connected ? account?.address?.toString() ?? null : null;
  const walletType =
    authenticated && privyWalletAddress
      ? "privy"
      : nativeWalletAddress
        ? "native"
        : null;
  const walletAddress =
    walletType === "privy"
      ? privyWalletAddress
      : walletType === "native"
        ? nativeWalletAddress
        : null;
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = async (walletOverride?: string | null) => {
    const resolvedWallet = walletOverride ?? walletAddress;
    if (!resolvedWallet) {
      setUser(null);
      return;
    }

    await convexClient.mutation(ensureProfile, { wallet: resolvedWallet });
    const profile = await convexClient.query(getProfile, { wallet: resolvedWallet });

    if (!profile) {
      setUser(null);
      return;
    }

    setUser({
      id: profile.wallet,
      name: profile.name,
      username: profile.username,
      bio: profile.bio,
      image: profile.image,
    });
  };

  useEffect(() => {
    let isMounted = true;
    const syncProfile = async () => {
      if (!ready && !walletAddress) {
        if (!isMounted) return;
        setIsLoading(true);
        return;
      }

      setIsLoading(true);

      if (!walletAddress) {
        if (!isMounted) return;
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        await refreshProfile();
      } catch {
        if (!isMounted) return;
        setUser(null);
      } finally {
        if (!isMounted) return;
        setIsLoading(false);
      }
    };

    void syncProfile();

    return () => {
      isMounted = false;
    };
  }, [authenticated, ready, walletAddress]);

  const openConnect = async () => {
    if (!ready) return;
    await login();
  };

  const logout = async () => {
    if (authenticated) {
      await privyLogout();
    }
    if (connected) {
      await disconnect();
    }
    setUser(null);
  };

  return (
    <UserContext.Provider
      value={{
        user,
        isLoading,
        walletAddress,
        walletType,
        openConnect,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export default UserProvider;

export const useUser = () => useContext(UserContext);
