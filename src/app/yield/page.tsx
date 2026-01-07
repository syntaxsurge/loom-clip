import MainLayout from "@/app/layouts/MainLayout";
import FlowLegend from "@/components/data-display/FlowLegend";
import YieldPanel from "@/features/yield/components/YieldPanel";
import YieldStreamingPanel from "@/features/yield/components/YieldStreamingPanel";

export default function YieldPage() {
  return (
    <MainLayout>
      <div className="w-full px-4 pb-24 pt-[100px] lg:pr-0">
        <div className="mx-auto w-full max-w-5xl space-y-6">
          <FlowLegend active="yield" />
          <YieldStreamingPanel />
          <YieldPanel
            title="Yield vault"
            description="MOVE vault for testnet deposits and withdrawals. Production swaps in audited strategies."
            yieldSourceCopy="Deposits and withdrawals update your vault position, while simulated yield streams add live feedback for the testnet demo."
            receiptTitle="Yield deposit receipt"
            receiptDescription="Latest deposit into the LoomClip yield vault."
            withdrawReceiptTitle="Yield withdrawal receipt"
            withdrawReceiptDescription="Latest withdrawal from the LoomClip yield vault."
            supportsWithdraw
          />
        </div>
      </div>
    </MainLayout>
  );
}
