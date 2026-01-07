import { convexClient } from "@/lib/convex/client";
import { getVaultTxTotals } from "@/lib/convex/functions";
import type { VaultTxKind, VaultTxTotals } from "@/app/types";

type VaultTotalsInput = {
  wallet: string;
  kind?: VaultTxKind;
  creatorId?: string;
  postId?: string;
};

const useGetVaultTxTotals = async (
  input: VaultTotalsInput,
): Promise<VaultTxTotals | null> => {
  if (!input.wallet) return null;
  return (await convexClient.query(getVaultTxTotals, input)) as VaultTxTotals;
};

export default useGetVaultTxTotals;
