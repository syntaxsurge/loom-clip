import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMovementAddress } from "./lib/address";

export const create = mutation({
  args: {
    postId: v.id("posts"),
    clipHash: v.string(),
    creatorId: v.string(),
    treasuryAddress: v.string(),
    sponsorAddress: v.string(),
    assets: v.string(),
    protocolFee: v.string(),
    txHash: v.string(),
    txVersion: v.optional(v.string()),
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

    if (!args.txHash.startsWith("0x") || args.txHash.length !== 66) {
      throw new Error("Invalid transaction hash.");
    }

    let assets: bigint;
    let protocolFee: bigint;
    try {
      assets = BigInt(args.assets);
      protocolFee = BigInt(args.protocolFee);
    } catch {
      throw new Error("Invalid asset or protocol fee value.");
    }
    if (assets <= 0n) {
      throw new Error("Assets must be greater than zero.");
    }
    if (protocolFee < 0n) {
      throw new Error("Protocol fee must be zero or greater.");
    }

    return await ctx.db.insert("sponsorCampaigns", {
      postId: args.postId,
      clipHash: args.clipHash,
      creatorId,
      treasuryAddress,
      sponsorAddress,
      assets: assets.toString(),
      protocolFee: protocolFee.toString(),
      txHash: args.txHash,
      txVersion: args.txVersion,
      createdAt: Date.now(),
    });
  },
});

export const byPostId = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, { postId }) => {
    return await ctx.db
      .query("sponsorCampaigns")
      .withIndex("by_postId", (q) => q.eq("postId", postId))
      .order("desc")
      .first();
  },
});
