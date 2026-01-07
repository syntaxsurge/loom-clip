"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { parseUnits, formatUnits } from "viem";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePrivy } from "@privy-io/react-auth";
import { useSignRawHash } from "@privy-io/react-auth/extended-chains";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import { PrivyConnectButton } from "@/components/ui/PrivyConnectButton";
import { movementConfig, explorerTxUrl } from "@/lib/movement/config";
import { submitMovementTransferNative, submitMovementTransferPrivy } from "@/lib/movement/client";
import { resolveSponsorTreasuryAddress } from "@/lib/movement/treasury";
import { getMovementWallet } from "@/lib/movement/wallet";
import { formatShortHash } from "@/lib/utils";
import { hashCampaignTerms, type CampaignTerms } from "@/features/sponsor/services/campaignTerms";
import useCreateCampaignReceipt from "@/app/hooks/useCreateCampaignReceipt";
import useCreateSponsorCampaign from "@/app/hooks/useCreateSponsorCampaign";
import useCreateVaultTx from "@/app/hooks/useCreateVaultTx";
import useGetVaultTxTotals from "@/app/hooks/useGetVaultTxTotals";
import type { SponsorCampaign, VaultTxTotals } from "@/app/types";

const DEFAULT_PROTOCOL_FEE_BPS = Number(
  process.env.NEXT_PUBLIC_SPONSOR_PROTOCOL_FEE_BPS ?? "500",
);
const SPONSOR_REACH_PER_MOVE_PER_HOUR = 120;

type SponsorPanelProps = {
  postId: string;
  creatorId: string;
  currentCampaign: SponsorCampaign | null;
  onCampaignCreated: (campaign: SponsorCampaign) => void;
};

export default function SponsorPanel({
  postId,
  creatorId,
  currentCampaign,
  onCampaignCreated,
}: SponsorPanelProps) {
  const { ready, authenticated, user } = usePrivy();
  const { signRawHash } = useSignRawHash();
  const { account, connected, signAndSubmitTransaction } = useWallet();
  const movementWallet = getMovementWallet(user);
  const walletPublicKey = movementWallet?.public_key ?? movementWallet?.publicKey ?? null;
  const privyWalletAddress = movementWallet?.address ?? null;
  const nativeWalletAddress = connected ? account?.address?.toString() ?? null : null;
  const isPrivyWallet = authenticated && Boolean(privyWalletAddress) && Boolean(walletPublicKey);
  const isNativeWallet = connected && !isPrivyWallet && Boolean(nativeWalletAddress);
  const walletAddress = isPrivyWallet ? privyWalletAddress : nativeWalletAddress;
  const sponsorTreasury = resolveSponsorTreasuryAddress();

  const [amount, setAmount] = useState("1");
  const [sponsorName, setSponsorName] = useState("");
  const [objective, setObjective] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [disclosure, setDisclosure] = useState("Sponsored");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ledgerSynced, setLedgerSynced] = useState(false);
  const [lastSponsorAmount, setLastSponsorAmount] = useState<bigint | null>(null);
  const [simulationStart, setSimulationStart] = useState<number | null>(null);
  const [simulationValue, setSimulationValue] = useState(0);
  const [sponsorTotals, setSponsorTotals] = useState<VaultTxTotals | null>(null);

  const parsedAmount = useMemo(() => {
    if (!amount) return 0n;
    try {
      return parseUnits(amount, movementConfig.assetDecimals);
    } catch {
      return 0n;
    }
  }, [amount]);

  const protocolFeeBps = Number.isFinite(DEFAULT_PROTOCOL_FEE_BPS)
    ? DEFAULT_PROTOCOL_FEE_BPS
    : 0;
  const protocolFee =
    parsedAmount > 0n && protocolFeeBps > 0
      ? (parsedAmount * BigInt(protocolFeeBps)) / 10_000n
      : 0n;
  const netAmount = parsedAmount - protocolFee;

  const formattedAmount = parsedAmount
    ? formatUnits(parsedAmount, movementConfig.assetDecimals)
    : "0";
  const formattedProtocolFee = formatUnits(
    protocolFee,
    movementConfig.assetDecimals,
  );
  const formattedNetAmount = formatUnits(netAmount, movementConfig.assetDecimals);

  function formatDisplayAmount(value: bigint) {
    if (value <= 0n) return "0";
    try {
      const raw = formatUnits(value, movementConfig.assetDecimals);
      const [whole, fraction] = raw.split(".");
      if (!fraction) return whole;
      const trimmed = fraction.slice(0, 6).replace(/0+$/, "");
      return trimmed ? `${whole}.${trimmed}` : whole;
    } catch {
      return value.toString();
    }
  }

  const confirmedTotal = sponsorTotals ? BigInt(sponsorTotals.confirmed) : 0n;
  const pendingTotal = sponsorTotals ? BigInt(sponsorTotals.pending) : 0n;
  const simulationPrincipal =
    confirmedTotal > 0n ? confirmedTotal : lastSponsorAmount;
  const simulationPrincipalMove = simulationPrincipal
    ? Number(formatUnits(simulationPrincipal, movementConfig.assetDecimals))
    : 0;
  const simulationActive = Boolean(simulationStart && simulationPrincipal);
  const statusLabel = isSubmitting
    ? "Awaiting signature"
    : txHash
      ? ledgerSynced
        ? "Receipt logged"
        : "Submitted"
      : "Ready";
  const simulationDisplay = simulationActive
    ? `${Math.floor(simulationValue).toLocaleString()} reach pts`
    : "Awaiting sponsorship";
  const rateDisplay = simulationActive
    ? `${(simulationPrincipalMove * SPONSOR_REACH_PER_MOVE_PER_HOUR).toFixed(1)} pts/hr`
    : "—";
  const totalSponsored = confirmedTotal + pendingTotal;
  const totalSponsoredDisplay = sponsorTotals
    ? formatDisplayAmount(totalSponsored)
    : "—";
  const confirmedDisplay = sponsorTotals
    ? formatDisplayAmount(confirmedTotal)
    : "—";
  const pendingDisplay = sponsorTotals
    ? formatDisplayAmount(pendingTotal)
    : "—";
  const updatedAtLabel =
    sponsorTotals?.updatedAt != null
      ? new Date(sponsorTotals.updatedAt).toLocaleString()
      : null;

  useEffect(() => {
    if (!simulationStart || !simulationPrincipal) return;
    if (!Number.isFinite(simulationPrincipalMove) || simulationPrincipalMove <= 0) {
      return;
    }

    const perSecondRate =
      (simulationPrincipalMove * SPONSOR_REACH_PER_MOVE_PER_HOUR) / 3600;
    const startedAt = simulationStart;

    const tick = () => {
      const elapsedSeconds = (Date.now() - startedAt) / 1000;
      setSimulationValue(perSecondRate * elapsedSeconds);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [simulationPrincipal, simulationPrincipalMove, simulationStart]);

  useEffect(() => {
    if (simulationStart || !simulationPrincipal || simulationPrincipal <= 0n) {
      return;
    }
    setLastSponsorAmount(simulationPrincipal);
    setSimulationStart(Date.now());
  }, [simulationPrincipal, simulationStart]);

  const refreshTotals = useCallback(async () => {
    if (!walletAddress) {
      setSponsorTotals(null);
      return;
    }

    const totals = await useGetVaultTxTotals({
      wallet: walletAddress,
      kind: "sponsorDeposit",
      postId,
    });
    setSponsorTotals(totals);
  }, [walletAddress, postId]);

  useEffect(() => {
    if (!walletAddress) return;
    void refreshTotals();
    const interval = setInterval(() => {
      void refreshTotals();
    }, 15000);
    return () => clearInterval(interval);
  }, [walletAddress, refreshTotals]);

  const terms: CampaignTerms | null = useMemo(() => {
    if (!sponsorName || !objective || !startDate || !endDate) return null;
    const deliverableList = deliverables
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    if (deliverableList.length === 0) return null;

    return {
      sponsorName: sponsorName.trim(),
      objective: objective.trim(),
      deliverables: deliverableList,
      startDateIso: startDate,
      endDateIso: endDate,
      disclosure: "Sponsored",
    };
  }, [deliverables, endDate, objective, sponsorName, startDate]);

  const termsHash = terms ? hashCampaignTerms(terms) : null;

  const canSubmit =
    ready &&
    (isPrivyWallet || isNativeWallet) &&
    Boolean(walletAddress) &&
    Boolean(sponsorTreasury) &&
    parsedAmount > 0n &&
    Boolean(terms) &&
    !isSubmitting;

  const handleSponsor = async () => {
    if (
      !canSubmit ||
      !walletAddress ||
      !sponsorTreasury ||
      !terms ||
      !termsHash
    )
      return;
    setError(null);
    setTxHash(null);
    setIsSubmitting(true);
    setLedgerSynced(false);
    setSimulationStart(null);
    setLastSponsorAmount(null);
    setSimulationValue(0);
    try {
      let submitted;
      if (isPrivyWallet) {
        if (!walletPublicKey) {
          throw new Error("Privy wallet not ready.");
        }
        submitted = await submitMovementTransferPrivy({
          sender: walletAddress,
          recipient: sponsorTreasury,
          amount,
          publicKey: walletPublicKey,
          signRawHash,
        });
      } else if (isNativeWallet) {
        submitted = await submitMovementTransferNative({
          sender: walletAddress,
          recipient: sponsorTreasury,
          amount,
          signAndSubmitTransaction,
        });
      } else {
        throw new Error("No wallet connected.");
      }

      if (!submitted.success) {
        throw new Error("Transaction failed to execute.");
      }

      setTxHash(submitted.hash);
      setLastSponsorAmount(parsedAmount);
      setSimulationStart(Date.now());
      setSimulationValue(0);

      await useCreateVaultTx({
        kind: "sponsorDeposit",
        wallet: walletAddress,
        creatorId,
        postId,
        assets: parsedAmount.toString(),
        txHash: submitted.hash,
        chainId: movementConfig.chainId,
      });

      await useCreateCampaignReceipt({
        postId,
        clipHash: postId,
        creatorId,
        sponsorAddress: walletAddress,
        treasuryAddress: sponsorTreasury,
        assets: parsedAmount.toString(),
        protocolFee: protocolFee.toString(),
        termsHash,
        txHash: submitted.hash,
        sponsorName: terms.sponsorName,
        objective: terms.objective,
        deliverables: terms.deliverables,
        startDateIso: terms.startDateIso,
        endDateIso: terms.endDateIso,
        disclosure,
      });

      await useCreateSponsorCampaign({
        postId,
        clipHash: postId,
        creatorId,
        treasuryAddress: sponsorTreasury,
        sponsorAddress: walletAddress,
        assets: parsedAmount.toString(),
        protocolFee: protocolFee.toString(),
        txHash: submitted.hash,
      });
      setLedgerSynced(true);
      await refreshTotals();

      onCampaignCreated({
        postId,
        clipHash: postId,
        creatorId,
        treasuryAddress: sponsorTreasury,
        sponsorAddress: walletAddress,
        assets: parsedAmount.toString(),
        protocolFee: protocolFee.toString(),
        txHash: submitted.hash,
        createdAt: Date.now(),
      } as SponsorCampaign);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sponsorship failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sponsor with MOVE</CardTitle>
        <CardDescription>
          Send MOVE to the sponsorship treasury and log your campaign terms on-chain.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">
              Plain English
            </div>
            <Badge variant="outline">Non-refundable</Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Sponsorship is a paid campaign. You send MOVE and record a verifiable receipt for this clip, including a
            hash of the campaign terms. Testnet sponsorships are non-refundable.
          </p>
        </div>

        {!sponsorTreasury && (
          <Alert variant="destructive">
            <AlertTitle>Missing sponsor treasury</AlertTitle>
            <AlertDescription>
              Set NEXT_PUBLIC_MOVEMENT_SPONSOR_TREASURY_ADDRESS to enable sponsorships.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Unable to sponsor</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-foreground">
                  How sponsorship works
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Sponsorships pair campaign terms with on-chain MOVE funding.
                </div>
              </div>
              <Badge variant="outline">MoveVM</Badge>
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
              <li>
                Define campaign terms; a terms hash is generated locally.
              </li>
              <li>
                Sign a single Movement transfer (no wrap/approve step on MoveVM).
              </li>
              <li>
                Receipts, terms hash, and activity update after confirmation.
              </li>
            </ol>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Available now
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  <li>Campaign terms + hash preview</li>
                  <li>On-chain treasury deposit</li>
                  <li>Receipt + explorer link</li>
                </ul>
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Mainnet campaign mechanics
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  <li>Escrowed milestone releases</li>
                  <li>Deliverable verification + reporting</li>
                  <li>Auto payouts or refunds</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-foreground">
                Testnet simulation
              </div>
              <Badge variant="warning">Simulation</Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Campaign reach is simulated on testnet for live feedback.
            </p>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="font-semibold">{statusLabel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Simulated campaign reach
                </span>
                <span className="font-semibold">{simulationDisplay}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Reach rate</span>
                <span className="font-semibold">{rateDisplay}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Update cadence</span>
                <span>Every second</span>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Simulation updates are for demo feedback only and do not represent
              mainnet performance.
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">FAQ</div>
              <div className="mt-1 text-xs text-muted-foreground">
                Common questions about sponsorship receipts.
              </div>
            </div>
            <Badge variant="outline">Help</Badge>
          </div>
          <Accordion type="single" collapsible className="mt-3">
            <AccordionItem value="sponsor-terms-hash">
              <AccordionTrigger>What is the terms hash?</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>
                    It’s a cryptographic fingerprint of the campaign terms (objective, deliverables, dates, and
                    disclosure). LoomClip stores the hash so the campaign can be verified later without publishing
                    private details.
                  </p>
                  <p>
                    The full terms are stored in the LoomClip receipt for UX, while the hash anchors integrity.
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="sponsor-protocol-fee">
              <AccordionTrigger>Where does the protocol fee go?</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>
                    The fee is calculated and recorded in the receipt so activity and leaderboards can attribute
                    value consistently.
                  </p>
                  <p>
                    On mainnet, protocol fees can be routed into the Yield vault to fund ecosystem rewards.
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="sponsor-refunds">
              <AccordionTrigger>Can I refund or withdraw a sponsorship?</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>
                    Not on testnet. Sponsorships are treated like a campaign purchase and are non-refundable in the
                    demo environment.
                  </p>
                  <p>
                    A production build can support escrowed milestones, dispute windows, and automated refunds.
                  </p>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">
                Your sponsorship totals
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Confirmed and pending MOVE contributions recorded for this clip.
              </div>
            </div>
            <Badge variant="outline">Live</Badge>
          </div>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Confirmed</span>
              <span>
                {confirmedDisplay} {movementConfig.assetSymbol}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending</span>
              <span>
                {pendingDisplay} {movementConfig.assetSymbol}
              </span>
            </div>
            <div className="flex items-center justify-between sm:col-span-2">
              <span className="text-muted-foreground">Total</span>
              <span>
                {totalSponsoredDisplay} {movementConfig.assetSymbol}
              </span>
            </div>
          </div>
          {updatedAtLabel && (
            <div className="mt-2 text-xs text-muted-foreground">
              Last updated {updatedAtLabel}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-medium">Treasury address</div>
            <div className="font-mono text-xs">
              {sponsorTreasury ? formatShortHash(sponsorTreasury) : "—"}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="sponsor-name">Sponsor name</Label>
            <Input
              id="sponsor-name"
              placeholder="Movement Creators Fund"
              value={sponsorName}
              onChange={(event) => setSponsorName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount ({movementConfig.assetSymbol})</Label>
            <Input
              id="amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="objective">Campaign objective</Label>
            <Input
              id="objective"
              placeholder="Drive Movement testnet usage"
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="deliverables">Deliverables (one per line)</Label>
            <Textarea
              id="deliverables"
              placeholder="Feature the clip on socials\nAdd Movement onboarding CTA"
              value={deliverables}
              onChange={(event) => setDeliverables(event.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="start-date">Start date</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="end-date">End date</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="disclosure">Disclosure</Label>
            <Input
              id="disclosure"
              value={disclosure}
              onChange={(event) => setDisclosure(event.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Protocol fee</span>
            <span>{formattedProtocolFee} {movementConfig.assetSymbol}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-muted-foreground">Net sponsor amount</span>
            <span>{formattedNetAmount} {movementConfig.assetSymbol}</span>
          </div>
          <div className="mt-3 text-xs text-muted-foreground">
            Fee rate: {protocolFeeBps / 100}%
          </div>
        </div>

        {termsHash && (
          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-xs">
            <div className="font-semibold text-muted-foreground">Terms hash</div>
            <div className="mt-2 font-mono break-all text-foreground">{termsHash}</div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void handleSponsor()}
            disabled={!canSubmit}
          >
            {isSubmitting ? "Submitting..." : "Sponsor with MOVE"}
          </Button>
          {!walletAddress && <PrivyConnectButton />}
          {txHash && (
            <Button asChild variant="ghost">
              <Link href={explorerTxUrl(txHash)} target="_blank" rel="noreferrer">
                View transaction
              </Link>
            </Button>
          )}
        </div>

        {currentCampaign && (
          <div className="flex items-center gap-2 text-xs">
            <Badge variant="success">Latest sponsor</Badge>
            <span className="text-muted-foreground">
              {formatUnits(BigInt(currentCampaign.assets), movementConfig.assetDecimals)} {movementConfig.assetSymbol}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
