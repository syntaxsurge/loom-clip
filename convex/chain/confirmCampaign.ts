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

export const confirmCampaignTx = internalAction({
  args: { campaignId: v.id("campaignReceipts") },
  handler: async (ctx, { campaignId }) => {
    const campaign = await ctx.runQuery(internal.campaignReceipts.getInternal, {
      campaignId,
    });

    if (!campaign) return;
    if (campaign.status === "confirmed" || campaign.status === "failed") return;

    if (!campaign.txHash.startsWith("0x") || campaign.txHash.length !== 66) {
      await ctx.runMutation(internal.campaignReceipts.markStatusInternal, {
        campaignId,
        status: "failed",
        confirmedAt: Date.now(),
      });
      return;
    }

    const aptos = createMovementClient();

    try {
      const executed = await aptos.waitForTransaction({
        transactionHash: campaign.txHash,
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
      await ctx.runMutation(internal.campaignReceipts.markStatusInternal, {
        campaignId,
        status,
        confirmedAt: Date.now(),
        chainVersion,
        chainTimestampIso,
      });
    } catch (error) {
      console.error("Failed to confirm campaign tx", campaign.txHash, error);
      await ctx.runMutation(internal.campaignReceipts.markStatusInternal, {
        campaignId,
        status: "failed",
        confirmedAt: Date.now(),
      });
    }
  },
});
