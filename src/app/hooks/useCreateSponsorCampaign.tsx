import { convexClient } from "@/lib/convex/client";
import { createSponsorCampaign } from "@/lib/convex/functions";

type SponsorCampaignInput = {
  postId: string;
  clipHash: string;
  creatorId: string;
  treasuryAddress: string;
  sponsorAddress: string;
  assets: string;
  protocolFee: string;
  txHash: string;
  txVersion?: string;
};

const useCreateSponsorCampaign = async (input: SponsorCampaignInput) => {
  return await convexClient.mutation(createSponsorCampaign, input);
};

export default useCreateSponsorCampaign;
