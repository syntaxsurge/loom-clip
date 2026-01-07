import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  profiles: defineTable({
    wallet: v.string(),
    name: v.string(),
    username: v.optional(v.string()),
    bio: v.string(),
    image: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_wallet", ["wallet"])
    .index("by_name", ["name"]),

  posts: defineTable({
    userId: v.string(),
    videoStorageId: v.id("_storage"),
    text: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_createdAt", ["createdAt"]),

  comments: defineTable({
    postId: v.id("posts"),
    userId: v.string(),
    text: v.string(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_user", ["userId"]),

  likes: defineTable({
    postId: v.id("posts"),
    userId: v.string(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_user", ["userId"])
    .index("by_post_and_user", ["postId", "userId"]),

  follows: defineTable({
    followerId: v.string(),
    followingId: v.string(),
    createdAt: v.number(),
  })
    .index("by_follower", ["followerId"])
    .index("by_following", ["followingId"])
    .index("by_follower_following", ["followerId", "followingId"]),

  projects: defineTable({
    wallet: v.string(),
    localId: v.string(),
    title: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_wallet", ["wallet"])
    .index("by_localId", ["localId"]),

  sponsorCampaigns: defineTable({
    postId: v.id("posts"),
    clipHash: v.string(),
    creatorId: v.string(),
    treasuryAddress: v.string(),
    sponsorAddress: v.string(),
    assets: v.string(),
    protocolFee: v.string(),
    txHash: v.string(),
    txVersion: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_postId", ["postId"])
    .index("by_creatorId", ["creatorId"])
    .index("by_sponsorAddress", ["sponsorAddress"]),

  campaignReceipts: defineTable({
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
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("failed"),
    ),
    confirmedAt: v.optional(v.number()),
    chainVersion: v.optional(v.number()),
    chainTimestampIso: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_txHash", ["txHash"])
    .index("by_creatorId", ["creatorId"])
    .index("by_postId", ["postId"])
    .index("by_status", ["status"]),

  vaultTx: defineTable({
    kind: v.union(
      v.literal("boostDeposit"),
      v.literal("sponsorDeposit"),
      v.literal("yieldDeposit"),
      v.literal("yieldWithdraw"),
    ),
    wallet: v.string(),
    creatorId: v.optional(v.string()),
    postId: v.optional(v.id("posts")),
    assets: v.string(),
    txHash: v.string(),
    chainId: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("failed"),
    ),
    confirmedAt: v.optional(v.number()),
    chainVersion: v.optional(v.number()),
    chainTimestampIso: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_wallet", ["wallet"])
    .index("by_wallet_kind", ["wallet", "kind"])
    .index("by_creatorId", ["creatorId"])
    .index("by_txHash", ["txHash"])
    .index("by_status", ["status"])
    .index("by_kind_status", ["kind", "status"]),

  activityEvents: defineTable({
    wallet: v.string(),
    chainId: v.number(),
    txHash: v.string(),
    kind: v.union(
      v.literal("boost_deposit"),
      v.literal("sponsor_deposit"),
      v.literal("yield_deposit"),
      v.literal("yield_withdraw"),
    ),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("failed"),
    ),
    title: v.string(),
    subtitle: v.optional(v.string()),
    href: v.string(),
    amount: v.optional(v.string()),
    assetSymbol: v.optional(v.string()),
  })
    .index("by_wallet", ["wallet"])
    .index("by_wallet_kind", ["wallet", "kind"])
    .index("by_txHash", ["txHash"]),

  leaderboardSnapshots: defineTable({
    ts: v.number(),
    topCreators: v.array(
      v.object({
        creatorId: v.string(),
        sponsored: v.string(),
        boost: v.string(),
      }),
    ),
    topBoosters: v.array(
      v.object({
        wallet: v.string(),
        boost: v.string(),
      }),
    ),
  }),
});
