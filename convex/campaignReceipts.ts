import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import {
  resolveActivityChainId,
  setActivityStatusByTxHash,
  upsertActivityEvent,
} from "./lib/activity";
import { requireMovementAddress } from "./lib/address";

export const create = mutation({
  args: {
    postId: v.id("posts"),
    clipHash: v.string(),
    creatorId: v.string(),
    sponsorAddress: v.string(),
    treasuryAddress: v.string(),
    assets: v.string(),
    protocolFee: v.string(),
    termsHash: v.string(),
    txHash: v.string(),
    txVersion: v.optional(v.string()),
    sponsorName: v.string(),
    objective: v.string(),
    deliverables: v.array(v.string()),
    startDateIso: v.string(),
    endDateIso: v.string(),
    disclosure: v.string(),
  },
  handler: async (ctx, args) => {
    const creatorId = requireMovementAddress(args.creatorId, "creator address");
    const sponsorAddress = requireMovementAddress(
      args.sponsorAddress,
      "sponsor address",
    );
    const treasuryAddress = requireMovementAddress(
      args.treasuryAddress,
      "treasury address",
    );
    const sponsorName = args.sponsorName.trim();
    const objective = args.objective.trim();
    const deliverables = args.deliverables.map((item) => item.trim()).filter(Boolean);
    const disclosure = args.disclosure.trim() || "Sponsored";

    if (!sponsorName) {
      throw new Error("Sponsor name is required.");
    }
    if (!objective) {
      throw new Error("Campaign objective is required.");
    }
    if (deliverables.length === 0) {
      throw new Error("At least one deliverable is required.");
    }
    const startMs = Date.parse(args.startDateIso);
    const endMs = Date.parse(args.endDateIso);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      throw new Error("Invalid campaign dates.");
    }
    if (startMs > endMs) {
      throw new Error("Campaign end date must be after start date.");
    }
    if (!args.txHash.startsWith("0x") || args.txHash.length !== 66) {
      throw new Error("Invalid transaction hash.");
    }
    if (!args.termsHash.startsWith("0x") || args.termsHash.length !== 66) {
      throw new Error("Invalid terms hash.");
    }

    const assets = BigInt(args.assets);
    if (assets <= 0n) {
      throw new Error("Assets must be greater than zero.");
    }
    let protocolFee: bigint;
    try {
      protocolFee = BigInt(args.protocolFee);
    } catch {
      throw new Error("Invalid protocol fee value.");
    }
    if (protocolFee < 0n) {
      throw new Error("Protocol fee must be zero or greater.");
    }

    const id = await ctx.db.insert("campaignReceipts", {
      postId: args.postId,
      clipHash: args.clipHash,
      creatorId,
      sponsorAddress,
      treasuryAddress,
      assets: assets.toString(),
      protocolFee: protocolFee.toString(),
      termsHash: args.termsHash,
      txHash: args.txHash,
      txVersion: args.txVersion,
      sponsorName,
      objective,
      deliverables,
      startDateIso: args.startDateIso,
      endDateIso: args.endDateIso,
      disclosure,
      status: "pending",
      createdAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.chain.confirmCampaign.confirmCampaignTx, {
      campaignId: id,
    });

    await upsertActivityEvent(ctx, {
      wallet: args.sponsorAddress,
      chainId: resolveActivityChainId(),
      txHash: args.txHash,
      kind: "sponsor_deposit",
      status: "pending",
      title: "Sponsored a clip",
      subtitle: sponsorName,
      href: `/campaign/${id}`,
      amount: assets.toString(),
      assetSymbol: "MOVE",
    });

    return id;
  },
});

export const get = query({
  args: { campaignId: v.id("campaignReceipts") },
  handler: async (ctx, { campaignId }) => {
    return await ctx.db.get(campaignId);
  },
});

export const getInternal = internalQuery({
  args: { campaignId: v.id("campaignReceipts") },
  handler: async (ctx, { campaignId }) => {
    return await ctx.db.get(campaignId);
  },
});

export const markStatusInternal = internalMutation({
  args: {
    campaignId: v.id("campaignReceipts"),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("failed"),
    ),
    confirmedAt: v.optional(v.number()),
    chainVersion: v.optional(v.number()),
    chainTimestampIso: v.optional(v.string()),
  },
  handler: async (
    ctx,
    { campaignId, status, confirmedAt, chainVersion, chainTimestampIso },
  ) => {
    const campaign = await ctx.db.get(campaignId);
    if (!campaign) return;

    const update: {
      status: typeof status;
      confirmedAt?: number;
      chainVersion?: number;
      chainTimestampIso?: string;
    } = { status };
    if (typeof confirmedAt === "number") {
      update.confirmedAt = confirmedAt;
    }
    if (typeof chainVersion === "number") {
      update.chainVersion = chainVersion;
    }
    if (typeof chainTimestampIso === "string") {
      update.chainTimestampIso = chainTimestampIso;
    }

    await ctx.db.patch(campaignId, update);
    await setActivityStatusByTxHash(ctx, { txHash: campaign.txHash, status });
  },
});

export const retryPending = internalMutation({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const batchSize = Math.min(Math.max(limit ?? 25, 1), 100);
    const pending = await ctx.db
      .query("campaignReceipts")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(batchSize);

    for (const campaign of pending) {
      await ctx.scheduler.runAfter(0, internal.chain.confirmCampaign.confirmCampaignTx, {
        campaignId: campaign._id,
      });
    }

    return pending.length;
  },
});
