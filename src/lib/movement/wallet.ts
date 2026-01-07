import type { User } from "@privy-io/react-auth";

type PrivyWalletAccount = {
  type: "wallet";
  address: string;
  id?: string | null;
  wallet_id?: string | null;
  chainType?: string;
  chain_type?: string;
  walletClientType?: string;
  publicKey?: string;
  public_key?: string;
};

type CreateWalletFunction = (params: { chainType: "aptos" }) => Promise<any>;

export function getMovementWallet(
  user:
    | User
    | { linkedAccounts?: unknown[]; linked_accounts?: unknown[] }
    | null
    | undefined,
) {
  const accounts =
    (user as { linkedAccounts?: unknown[]; linked_accounts?: unknown[] })
      ?.linkedAccounts ??
    (user as { linkedAccounts?: unknown[]; linked_accounts?: unknown[] })
      ?.linked_accounts ??
    [];

  for (const account of accounts) {
    if (!account || typeof account !== "object") continue;
    const wallet = account as PrivyWalletAccount;
    if (wallet.type !== "wallet") continue;
    const chainType = wallet.chainType ?? wallet.chain_type;
    if (chainType !== "movement" && chainType !== "aptos") continue;
    return wallet;
  }

  return null;
}

export async function createMovementWallet(
  user: User | null | undefined,
  createWallet: CreateWalletFunction,
) {
  const existing = getMovementWallet(user);
  if (existing) {
    return existing;
  }

  const result = await createWallet({ chainType: "aptos" });
  return result.wallet ?? (result as unknown as PrivyWalletAccount);
}
