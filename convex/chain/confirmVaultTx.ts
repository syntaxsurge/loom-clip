import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";
import { createMovementClient } from "../movement";

function toIsoTimestamp(value?: string) {
  if (!value) return undefined;
  const raw = Number(value);
  if (!Number.isFinite(raw)) return undefined;
  const ms = raw > 1_000_000_000_000 ? Math.floor(raw / 1000) : raw * 1000;
  return new Date(ms).toISOString();
}

export const confirmVaultTx = internalAction({
  args: { vaultTxId: v.id("vaultTx") },
  handler: async (ctx, { vaultTxId }) => {
    const vaultTx = await ctx.runQuery(internal.vaultTx.getInternal, {
      vaultTxId,
    });

    if (!vaultTx) return;
    if (vaultTx.status === "confirmed" || vaultTx.status === "failed") return;

    if (!vaultTx.txHash.startsWith("0x") || vaultTx.txHash.length !== 66) {
      await ctx.runMutation(internal.vaultTx.markStatusInternal, {
        vaultTxId,
        status: "failed",
        confirmedAt: Date.now(),
      });
      return;
    }

    const aptos = createMovementClient();

    try {
      const executed = await aptos.waitForTransaction({
        transactionHash: vaultTx.txHash,
      });

      const parsedVersion = Number(executed.version);
      const chainVersion = Number.isFinite(parsedVersion)
        ? parsedVersion
        : undefined;
      const chainTimestampIso =
        "timestamp" in executed
          ? toIsoTimestamp((executed as { timestamp?: string }).timestamp)
          : undefined;

      const status = executed.success ? "confirmed" : "failed";
      await ctx.runMutation(internal.vaultTx.markStatusInternal, {
        vaultTxId,
        status,
        confirmedAt: Date.now(),
        chainVersion,
        chainTimestampIso,
      });
    } catch (error) {
      console.error("Failed to confirm vault tx", vaultTx.txHash, error);
      await ctx.runMutation(internal.vaultTx.markStatusInternal, {
        vaultTxId,
        status: "failed",
        confirmedAt: Date.now(),
      });
    }
  },
});
