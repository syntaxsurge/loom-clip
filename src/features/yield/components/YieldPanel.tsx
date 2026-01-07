"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatUnits, parseUnits } from "viem";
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
import { usePrivy } from "@privy-io/react-auth";
import { useSignRawHash } from "@privy-io/react-auth/extended-chains";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import { PrivyConnectButton } from "@/components/ui/PrivyConnectButton";
import { movementConfig, explorerTxUrl } from "@/lib/movement/config";
import {
  getYieldVaultStatus,
  getYieldVaultPosition,
  submitMovementTransferNative,
  submitMovementTransferPrivy,
  submitYieldDepositNative,
  submitYieldDepositPrivy,
  submitYieldInitNative,
  submitYieldInitPrivy,
  submitYieldWithdrawNative,
  submitYieldWithdrawPrivy,
  type YieldVaultPosition,
} from "@/lib/movement/client";
import { normalizeMovementAddress } from "@/lib/movement/address";
import { resolveYieldTreasuryAddress } from "@/lib/movement/treasury";
import { getMovementWallet } from "@/lib/movement/wallet";
import { formatShortHash } from "@/lib/utils";
import useCreateVaultTx from "@/app/hooks/useCreateVaultTx";
import useGetVaultTxTotals from "@/app/hooks/useGetVaultTxTotals";
import type { VaultTxKind, VaultTxTotals } from "@/app/types";

const DEFAULT_AMOUNT = "1";
const YIELD_SIM_APY = 8.2;
const BOOST_POINTS_PER_MOVE_PER_HOUR = 18;

type YieldPanelProps = {
  title: string;
  description: string;
  yieldSourceCopy: string;
  receiptTitle: string;
  receiptDescription: string;
  withdrawReceiptTitle?: string;
  withdrawReceiptDescription?: string;
  treasuryAddress?: string;
  kind?: VaultTxKind;
  creatorId?: string;
  postId?: string;
  ctaLabel?: string;
  withdrawCtaLabel?: string;
  supportsWithdraw?: boolean;
};

export default function YieldPanel({
  title,
  description,
  yieldSourceCopy,
  receiptTitle,
  receiptDescription,
  withdrawReceiptTitle,
  withdrawReceiptDescription,
  treasuryAddress,
  kind = "yieldDeposit",
  creatorId,
  postId,
  ctaLabel = "Deposit MOVE",
  withdrawCtaLabel = "Withdraw MOVE",
  supportsWithdraw = false,
}: YieldPanelProps) {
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
  const yieldTreasury = treasuryAddress ?? resolveYieldTreasuryAddress();
  const isBoostFlow = kind === "boostDeposit";
  const isYieldFlow = kind === "yieldDeposit";
  const hasVaultModule = Boolean(movementConfig.packageAddress);
  const [vaultReady, setVaultReady] = useState<boolean | null>(null);
  const vaultModeEnabled = isYieldFlow && hasVaultModule && vaultReady === true;
  const vaultCheckPending = isYieldFlow && hasVaultModule && vaultReady === null;
  const allowWithdraw = supportsWithdraw && isYieldFlow && vaultModeEnabled;
  const vaultAddress = vaultModeEnabled ? movementConfig.packageAddress : yieldTreasury;
  const vaultLabel = vaultModeEnabled ? "Vault module" : "Treasury address";
  const withdrawabilityLabel = isYieldFlow
    ? allowWithdraw
      ? "Withdrawable"
      : "Deposits only"
    : "Non-withdrawable";
  const plainEnglishCopy = isBoostFlow
    ? {
        title: "Plain English",
        body: "Boosts are tips that support a creator and strengthen their discovery signal. Boosts are non-refundable on testnet.",
      }
    : {
        title: "Plain English",
        body: allowWithdraw
          ? "This is a savings-style vault. Deposit MOVE, then withdraw up to your on-chain vault position anytime. Testnet yield is simulated for live feedback."
          : "This flow is in transfer-only mode. Deposits land in the treasury address and are not withdrawable from the app until the yield vault module is initialized.",
      };

  const flowCopy = isBoostFlow
    ? {
        title: "How boosts work",
        summary:
          "Boosts are direct creator support deposits that raise discovery signals.",
        steps: [
          "Sign a single Movement transfer to the boost treasury (no wrap/approve step on MoveVM).",
          "Boost receipts attribute the deposit to this creator.",
          "Leaderboards and activity update after confirmation.",
        ],
        availableNow: [
          "One-step MOVE boost deposits",
          "Boosts are non-withdrawable on testnet",
          "On-chain boost receipts",
          "Leaderboard + activity feed updates",
        ],
        mainnetTitle: "Mainnet boost mechanics",
        mainnetItems: [
          "Time-weighted boost scoring",
          "Creator milestones and unlocks",
          "Boost multipliers for verified impact",
        ],
        simulationLabel: "Simulated boost lift",
        simulationNote:
          "Boost impact is simulated on testnet for live feedback.",
        rateLabel: "Impact rate",
        rateUnit: "pts/hr",
      }
    : {
        title: "How yield works",
        summary:
          "Deposit or withdraw MOVE in the yield vault. Testnet yield is simulated for live feedback.",
        steps: [
          "Sign a deposit or withdrawal transaction (no wrap/approve step on MoveVM).",
          "Vault shares track your position and adjust on each action.",
          "Receipts and activity update after confirmation.",
        ],
        availableNow: [
          "MOVE deposits and withdrawals",
          "On-chain receipt + explorer link",
          "Simulation feedback + activity feed updates",
        ],
        mainnetTitle: "Mainnet strategy ideas",
        mainnetItems: [
          "MOVE staking + validator delegation",
          "Over-collateralized lending markets",
          "Liquidity provisioning with risk caps",
          "Market-neutral vaults with audited partners",
        ],
        simulationLabel: "Simulated yield earned",
        simulationNote:
          "Yield accrual is simulated on testnet for live feedback.",
        rateLabel: "Simulated APY",
        rateUnit: "APY",
      };

  const [amount, setAmount] = useState(DEFAULT_AMOUNT);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<"deposit" | "withdraw" | null>(
    null,
  );
  const isSubmitting = activeAction !== null;
  const [initSubmitting, setInitSubmitting] = useState(false);
  const [lastAction, setLastAction] = useState<"deposit" | "withdraw" | null>(
    null,
  );
  const [ledgerSynced, setLedgerSynced] = useState(false);
  const [lastActionAmount, setLastActionAmount] = useState<bigint | null>(null);
  const [simulationStart, setSimulationStart] = useState<number | null>(null);
  const [simulationValue, setSimulationValue] = useState(0);
  const [depositTotals, setDepositTotals] = useState<VaultTxTotals | null>(null);
  const [withdrawTotals, setWithdrawTotals] = useState<VaultTxTotals | null>(null);
  const [initTxHash, setInitTxHash] = useState<string | null>(null);
  const [vaultPosition, setVaultPosition] = useState<YieldVaultPosition | null>(null);
  const [vaultPositionLoading, setVaultPositionLoading] = useState(false);

  const parsedAmount = useMemo(() => {
    if (!amount) return 0n;
    try {
      return parseUnits(amount, movementConfig.assetDecimals);
    } catch {
      return 0n;
    }
  }, [amount]);

  const formattedAmount = parsedAmount
    ? formatUnits(parsedAmount, movementConfig.assetDecimals)
    : "0";
  const depositConfirmed = depositTotals ? BigInt(depositTotals.confirmed) : 0n;
  const depositPending = depositTotals ? BigInt(depositTotals.pending) : 0n;
  const withdrawConfirmed = withdrawTotals ? BigInt(withdrawTotals.confirmed) : 0n;
  const withdrawPending = withdrawTotals ? BigInt(withdrawTotals.pending) : 0n;
  const netConfirmed =
    isYieldFlow && withdrawTotals ? depositConfirmed - withdrawConfirmed : depositConfirmed;
  const safeNetConfirmed = netConfirmed > 0n ? netConfirmed : 0n;
  const withdrawableConfirmed = allowWithdraw
    ? vaultPosition?.estimatedAssets ?? 0n
    : safeNetConfirmed;
  const simulationPrincipal = allowWithdraw
    ? withdrawableConfirmed > 0n
      ? withdrawableConfirmed
      : lastActionAmount
    : safeNetConfirmed > 0n
      ? safeNetConfirmed
      : lastActionAmount;
  const simulationPrincipalMove = simulationPrincipal
    ? Number(formatUnits(simulationPrincipal, movementConfig.assetDecimals))
    : 0;
  const simulationActive = Boolean(simulationStart && simulationPrincipal);
  const formatDisplayAmount = (value: bigint) => {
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
  };
  const updatedAtLabel =
    depositTotals?.updatedAt != null
      ? new Date(depositTotals.updatedAt).toLocaleString()
      : null;
  const depositConfirmedDisplay = depositTotals
    ? formatDisplayAmount(depositConfirmed)
    : "—";
  const depositPendingDisplay = depositTotals
    ? formatDisplayAmount(depositPending)
    : "—";
  const withdrawConfirmedDisplay = withdrawTotals
    ? formatDisplayAmount(withdrawConfirmed)
    : isYieldFlow
      ? "0"
      : "—";
  const withdrawPendingDisplay = withdrawTotals
    ? formatDisplayAmount(withdrawPending)
    : isYieldFlow
      ? "0"
      : "—";
  const netConfirmedDisplay = depositTotals
    ? formatDisplayAmount(safeNetConfirmed)
    : "—";
  const amountHint = allowWithdraw
    ? `Current amount: ${formattedAmount} ${movementConfig.assetSymbol}. Use it for deposits or withdrawals.`
    : `You are depositing ${formattedAmount} ${movementConfig.assetSymbol}.`;
  const receiptHeading =
    lastAction === "withdraw"
      ? withdrawReceiptTitle ?? "Yield withdrawal"
      : receiptTitle;
  const receiptCopy =
    lastAction === "withdraw"
      ? withdrawReceiptDescription ?? receiptDescription
      : receiptDescription;
  const statusLabel = isSubmitting
    ? "Awaiting signature"
    : txHash
      ? ledgerSynced
        ? "Receipt logged"
        : "Submitted"
      : "Ready";
  const simulationDisplay = simulationActive
    ? isBoostFlow
      ? `${Math.floor(simulationValue).toLocaleString()} pts`
      : `${simulationValue.toFixed(6)} ${movementConfig.assetSymbol}`
    : allowWithdraw
      ? "Awaiting activity"
      : "Awaiting deposit";
  const simulationPrincipalDisplay =
    simulationPrincipal && simulationPrincipal > 0n
      ? `${formatDisplayAmount(simulationPrincipal)} ${movementConfig.assetSymbol}`
      : "—";
  const simulationTotalDisplay =
    simulationActive && !isBoostFlow
      ? `${(simulationPrincipalMove + simulationValue).toFixed(6)} ${movementConfig.assetSymbol}`
      : "—";
  const rateDisplay = isBoostFlow
    ? simulationActive
      ? `${(simulationPrincipalMove * BOOST_POINTS_PER_MOVE_PER_HOUR).toFixed(1)} ${flowCopy.rateUnit}`
      : "—"
    : `${YIELD_SIM_APY.toFixed(1)}% ${flowCopy.rateUnit}`;
  const normalizedWallet = useMemo(() => {
    if (!walletAddress) return null;
    try {
      return normalizeMovementAddress(walletAddress);
    } catch {
      return null;
    }
  }, [walletAddress]);
  const isVaultAdmin = Boolean(
    movementConfig.packageAddress &&
      normalizedWallet &&
      movementConfig.packageAddress === normalizedWallet,
  );

  useEffect(() => {
    if (!simulationStart || !simulationPrincipal) return;
    if (!Number.isFinite(simulationPrincipalMove) || simulationPrincipalMove <= 0) return;

    const perSecondRate = isBoostFlow
      ? (simulationPrincipalMove * BOOST_POINTS_PER_MOVE_PER_HOUR) / 3600
      : (simulationPrincipalMove * YIELD_SIM_APY) / 100 / 365 / 24 / 3600;
    const startedAt = simulationStart;

    const tick = () => {
      const elapsedSeconds = (Date.now() - startedAt) / 1000;
      setSimulationValue(perSecondRate * elapsedSeconds);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isBoostFlow, simulationPrincipal, simulationPrincipalMove, simulationStart]);

  useEffect(() => {
    if (simulationStart || !simulationPrincipal || simulationPrincipal <= 0n) {
      return;
    }
    setLastActionAmount(simulationPrincipal);
    setSimulationStart(Date.now());
  }, [simulationPrincipal, simulationStart]);

  useEffect(() => {
    if (!isYieldFlow || !hasVaultModule) {
      setVaultReady(null);
      return;
    }
    let isMounted = true;
    setVaultReady(null);

    (async () => {
      const status = await getYieldVaultStatus();
      if (!isMounted) return;
      setVaultReady(Boolean(status));
    })();

    return () => {
      isMounted = false;
    };
  }, [hasVaultModule, isYieldFlow]);

  const refreshVaultPosition = useCallback(async () => {
    if (!allowWithdraw || !walletAddress) {
      setVaultPosition(null);
      return;
    }
    setVaultPositionLoading(true);
    try {
      const position = await getYieldVaultPosition(walletAddress);
      setVaultPosition(position);
    } finally {
      setVaultPositionLoading(false);
    }
  }, [allowWithdraw, walletAddress]);

  useEffect(() => {
    if (!allowWithdraw || !walletAddress) {
      setVaultPosition(null);
      setVaultPositionLoading(false);
      return;
    }

    void refreshVaultPosition();
    const interval = setInterval(() => {
      void refreshVaultPosition();
    }, 15000);
    return () => clearInterval(interval);
  }, [allowWithdraw, refreshVaultPosition, walletAddress]);

  const refreshTotals = useCallback(async () => {
    if (!walletAddress) {
      setDepositTotals(null);
      setWithdrawTotals(null);
      return;
    }

    const nextDeposits = await useGetVaultTxTotals({
      wallet: walletAddress,
      kind,
      creatorId,
      postId,
    });
    setDepositTotals(nextDeposits);

    if (isYieldFlow) {
      const nextWithdrawals = await useGetVaultTxTotals({
        wallet: walletAddress,
        kind: "yieldWithdraw",
      });
      setWithdrawTotals(nextWithdrawals);
    } else {
      setWithdrawTotals(null);
    }
  }, [walletAddress, kind, creatorId, postId, isYieldFlow]);

  useEffect(() => {
    if (!walletAddress) return;
    void refreshTotals();
    const interval = setInterval(() => {
      void refreshTotals();
    }, 15000);
    return () => clearInterval(interval);
  }, [walletAddress, refreshTotals]);

  const requiresTreasury = !isYieldFlow || !vaultModeEnabled;
  const hasDepositTarget = requiresTreasury ? Boolean(yieldTreasury) : true;
  const canDeposit =
    ready &&
    (isPrivyWallet || isNativeWallet) &&
    Boolean(walletAddress) &&
    hasDepositTarget &&
    parsedAmount > 0n &&
    !isSubmitting &&
    !vaultCheckPending &&
    !initSubmitting;
  const canWithdraw =
    allowWithdraw &&
    ready &&
    (isPrivyWallet || isNativeWallet) &&
    Boolean(walletAddress) &&
    parsedAmount > 0n &&
    withdrawableConfirmed > 0n &&
    parsedAmount <= withdrawableConfirmed &&
    !isSubmitting &&
    !initSubmitting;
  const showMissingTarget = requiresTreasury && !yieldTreasury;
  const missingTargetMessage = isBoostFlow
    ? "Set NEXT_PUBLIC_MOVEMENT_BOOST_TREASURY_ADDRESS to enable boost deposits."
    : hasVaultModule
      ? "Yield vault is unavailable. Set NEXT_PUBLIC_MOVEMENT_YIELD_TREASURY_ADDRESS for transfer-only deposits or initialize the vault module."
      : "Set NEXT_PUBLIC_MOVEMENT_PACKAGE_ADDRESS to enable yield vault actions, or provide NEXT_PUBLIC_MOVEMENT_YIELD_TREASURY_ADDRESS for transfer-only mode.";

  const handleInitVault = async () => {
    if (!isVaultAdmin) return;
    if (!walletAddress) return;
    if (!hasVaultModule) return;
    if (initSubmitting) return;

    setError(null);
    setInitTxHash(null);
    setInitSubmitting(true);

    try {
      let submitted;

      if (isPrivyWallet) {
        if (!walletPublicKey) {
          throw new Error("Privy wallet not ready.");
        }
        submitted = await submitYieldInitPrivy({
          sender: walletAddress,
          publicKey: walletPublicKey,
          signRawHash,
        });
      } else if (isNativeWallet) {
        submitted = await submitYieldInitNative({
          sender: walletAddress,
          signAndSubmitTransaction,
        });
      } else {
        throw new Error("No wallet connected.");
      }

      if (!submitted.success) {
        throw new Error("Vault initialization failed.");
      }

      setInitTxHash(submitted.hash);
      const status = await getYieldVaultStatus();
      setVaultReady(Boolean(status));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to initialize the vault.",
      );
    } finally {
      setInitSubmitting(false);
    }
  };

  const handleAction = async (action: "deposit" | "withdraw") => {
    const isDeposit = action === "deposit";
    if (isDeposit ? !canDeposit : !canWithdraw) return;
    if (!walletAddress) return;
    if (requiresTreasury && !yieldTreasury) return;
    if (vaultCheckPending) return;

    setError(null);
    setTxHash(null);
    setInitTxHash(null);
    setActiveAction(action);
    setLedgerSynced(false);
    setSimulationStart(null);
    setLastActionAmount(null);
    setSimulationValue(0);

    try {
      let submitted;
      const useVaultModule = isYieldFlow && vaultModeEnabled;
      if (isPrivyWallet) {
        if (!walletPublicKey) {
          throw new Error("Privy wallet not ready.");
        }
        if (useVaultModule) {
          submitted = isDeposit
            ? await submitYieldDepositPrivy({
                sender: walletAddress,
                amount,
                publicKey: walletPublicKey,
                signRawHash,
              })
            : await submitYieldWithdrawPrivy({
                sender: walletAddress,
                amount,
                publicKey: walletPublicKey,
                signRawHash,
              });
        } else {
          submitted = await submitMovementTransferPrivy({
            sender: walletAddress,
            recipient: yieldTreasury as string,
            amount,
            publicKey: walletPublicKey,
            signRawHash,
          });
        }
      } else if (isNativeWallet) {
        if (useVaultModule) {
          submitted = isDeposit
            ? await submitYieldDepositNative({
                sender: walletAddress,
                amount,
                signAndSubmitTransaction,
              })
            : await submitYieldWithdrawNative({
                sender: walletAddress,
                amount,
                signAndSubmitTransaction,
              });
        } else {
          submitted = await submitMovementTransferNative({
            sender: walletAddress,
            recipient: yieldTreasury as string,
            amount,
            signAndSubmitTransaction,
          });
        }
      } else {
        throw new Error("No wallet connected.");
      }

      if (!submitted.success) {
        throw new Error("Transaction failed to execute.");
      }

      setTxHash(submitted.hash);
      setLastAction(action);
      const nextSimulationAmount = isDeposit
        ? parsedAmount
        : withdrawableConfirmed > parsedAmount
          ? withdrawableConfirmed - parsedAmount
          : 0n;
      setLastActionAmount(nextSimulationAmount > 0n ? nextSimulationAmount : parsedAmount);
      setSimulationStart(Date.now());
      setSimulationValue(0);

      await useCreateVaultTx({
        kind: isDeposit ? kind : "yieldWithdraw",
        wallet: walletAddress,
        creatorId,
        postId,
        assets: parsedAmount.toString(),
        txHash: submitted.hash,
        chainId: movementConfig.chainId,
      });
      setLedgerSynced(true);
      await refreshTotals();
      await refreshVaultPosition();
    } catch (err) {
      const fallback = isDeposit ? "Deposit failed." : "Withdrawal failed.";
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge variant="outline">Movement testnet</Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground">{yieldSourceCopy}</p>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">
              {plainEnglishCopy.title}
            </div>
            <Badge variant={allowWithdraw ? "success" : "outline"}>
              {withdrawabilityLabel}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{plainEnglishCopy.body}</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-foreground">
                  {flowCopy.title}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {flowCopy.summary}
                </div>
              </div>
              <Badge variant="outline">MoveVM</Badge>
            </div>
            <ol className="mt-3 list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
              {flowCopy.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-foreground">
                  Available now
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {flowCopy.availableNow.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-semibold text-foreground">
                  {flowCopy.mainnetTitle}
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {flowCopy.mainnetItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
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
              {flowCopy.simulationNote}
            </p>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="font-semibold">{statusLabel}</span>
              </div>
              {!isBoostFlow ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Principal</span>
                  <span className="font-semibold">{simulationPrincipalDisplay}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {flowCopy.simulationLabel}
                </span>
                <span className="font-semibold">{simulationDisplay}</span>
              </div>
              {!isBoostFlow ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total simulated value</span>
                  <span className="font-semibold">{simulationTotalDisplay}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {flowCopy.rateLabel}
                </span>
                <span className="font-semibold">{rateDisplay}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Update cadence</span>
                <span>Every second</span>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Simulation updates are for demo feedback only and do not represent
              mainnet returns.
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">FAQ</div>
              <div className="mt-1 text-xs text-muted-foreground">
                Quick answers to common Movement questions.
              </div>
            </div>
            <Badge variant="outline">Help</Badge>
          </div>
          <Accordion type="single" collapsible className="mt-3">
            {isBoostFlow ? (
              <>
                <AccordionItem value="boost-withdraw">
                  <AccordionTrigger>Can I withdraw a boost?</AccordionTrigger>
                  <AccordionContent>
                    <div className="text-xs text-muted-foreground">
                      Boosts are treated like tips: they are not withdrawable on testnet and are meant to support
                      creators directly.
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="boost-impact">
                  <AccordionTrigger>What does boosting do?</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 text-xs text-muted-foreground">
                      <p>
                        Boosts are recorded as on-chain MOVE transfers and logged as LoomClip receipts. They
                        increase creator discovery signals and power the boost leaderboard.
                      </p>
                      <p>
                        The “Simulated boost lift” panel is a demo-only indicator so you can see the impact update
                        in real time on testnet.
                      </p>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="boost-yield">
                  <AccordionTrigger>Do boosts earn yield?</AccordionTrigger>
                  <AccordionContent>
                    <div className="text-xs text-muted-foreground">
                      No. Yield is specific to the Yield vault. Boosts are creator support deposits and do not
                      accrue simulated yield.
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </>
            ) : (
              <>
                <AccordionItem value="yield-withdraw">
                  <AccordionTrigger>Can I withdraw my deposit?</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 text-xs text-muted-foreground">
                      {allowWithdraw ? (
                        <p>
                          Yes. Deposits go into the on-chain vault module and you can withdraw up to your vault
                          position at any time.
                        </p>
                      ) : (
                        <p>
                          Not yet. The vault module is not initialized, so deposits fall back to the treasury address
                          and withdrawals stay disabled.
                        </p>
                      )}
                      <p>
                        If you made deposits while the vault was in treasury mode, those transfers are not
                        withdrawable from the app.
                      </p>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="yield-source">
                  <AccordionTrigger>Where does yield come from?</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 text-xs text-muted-foreground">
                      <p>
                        On testnet, yield is simulated so you can see a live counter while you demo the product.
                      </p>
                      <p>
                        On mainnet, the vault can route assets into audited strategies (staking, lending, LPs, and
                        other market-neutral approaches).
                      </p>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="yield-wallet-balance">
                  <AccordionTrigger>Why doesn’t my wallet balance increase as yield ticks?</AccordionTrigger>
                  <AccordionContent>
                    <div className="text-xs text-muted-foreground">
                      Your wallet balance changes only when you deposit or withdraw. The testnet yield ticker is a
                      simulated value for demo feedback, not an on-chain balance update.
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </>
            )}
          </Accordion>
        </div>

        {showMissingTarget && (
          <Alert variant="destructive">
            <AlertTitle>Missing deposit target</AlertTitle>
            <AlertDescription>{missingTargetMessage}</AlertDescription>
          </Alert>
        )}

        {vaultCheckPending && (
          <Alert variant="warning">
            <AlertTitle>Checking yield vault status</AlertTitle>
            <AlertDescription>
              Verifying whether the on-chain yield vault is initialized on Movement testnet.
            </AlertDescription>
          </Alert>
        )}

        {isYieldFlow && hasVaultModule && vaultReady === false && (
          <Alert variant="warning">
            <AlertTitle>Yield vault not initialized</AlertTitle>
            <AlertDescription>
              Deposits will fall back to the treasury address and withdrawals remain disabled
              until the vault is initialized.
            </AlertDescription>
            {movementConfig.packageAddress && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>
                  Vault admin: {formatShortHash(movementConfig.packageAddress)}
                </span>
                {isVaultAdmin ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleInitVault()}
                    disabled={initSubmitting}
                  >
                    {initSubmitting ? "Initializing..." : "Initialize vault"}
                  </Button>
                ) : (
                  <span>
                    Connect the vault admin wallet to initialize.
                  </span>
                )}
              </div>
            )}
          </Alert>
        )}

        {supportsWithdraw && isYieldFlow && !hasVaultModule && (
          <Alert variant="warning">
            <AlertTitle>Yield vault module required</AlertTitle>
            <AlertDescription>
              Set NEXT_PUBLIC_MOVEMENT_PACKAGE_ADDRESS to enable on-chain withdrawals.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Transaction failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{vaultLabel}</span>
            <span className="font-mono">
              {vaultAddress ? formatShortHash(vaultAddress) : "—"}
            </span>
          </div>
          {vaultAddress && (
            <div className="mt-2 text-xs text-muted-foreground">
              {isYieldFlow && hasVaultModule
                ? "Vault module account for Movement testnet deposits and withdrawals."
                : "All deposits settle to this Movement account."}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-foreground">
                Your position
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Confirmed and pending amounts tracked by LoomClip receipts.
              </div>
            </div>
            <Badge variant="outline">Live</Badge>
          </div>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Confirmed deposits</span>
              <span>
                {depositConfirmedDisplay} {movementConfig.assetSymbol}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Pending deposits</span>
              <span>
                {depositPendingDisplay} {movementConfig.assetSymbol}
              </span>
            </div>
            {isYieldFlow ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Confirmed withdrawals
                  </span>
                  <span>
                    {withdrawConfirmedDisplay} {movementConfig.assetSymbol}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Pending withdrawals</span>
                  <span>
                    {withdrawPendingDisplay} {movementConfig.assetSymbol}
                  </span>
                </div>
                <div className="flex items-center justify-between sm:col-span-2">
                  <span className="text-muted-foreground">App ledger net</span>
                  <span>
                    {netConfirmedDisplay} {movementConfig.assetSymbol}
                  </span>
                </div>
                {hasVaultModule ? (
                  <div className="flex items-center justify-between sm:col-span-2">
                    <span className="text-muted-foreground">
                      Vault withdrawable (est.)
                    </span>
                    <span>
                      {allowWithdraw
                        ? vaultPositionLoading
                          ? "Checking…"
                          : `${formatDisplayAmount(withdrawableConfirmed)} ${movementConfig.assetSymbol}`
                        : "Withdrawals disabled"}
                    </span>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          {updatedAtLabel && (
            <div className="mt-2 text-xs text-muted-foreground">
              Last updated {updatedAtLabel}
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-2">
            <label htmlFor="yield-amount" className="text-sm font-medium">
              Amount ({movementConfig.assetSymbol})
            </label>
            <Input
              id="yield-amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
            <div className="text-xs text-muted-foreground">
              {amountHint}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Button onClick={() => void handleAction("deposit")} disabled={!canDeposit}>
              {activeAction === "deposit" ? "Submitting deposit..." : ctaLabel}
            </Button>
            {allowWithdraw && (
              <Button
                variant="outline"
                onClick={() => void handleAction("withdraw")}
                disabled={!canWithdraw}
              >
                {activeAction === "withdraw"
                  ? "Submitting withdrawal..."
                  : withdrawCtaLabel}
              </Button>
            )}
            {!walletAddress && <PrivyConnectButton />}
          </div>
        </div>

        {txHash && (
          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
            <div className="font-semibold">{receiptHeading}</div>
            <div className="text-muted-foreground">{receiptCopy}</div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs">{formatShortHash(txHash)}</span>
              <Button asChild size="sm" variant="ghost">
                <Link href={explorerTxUrl(txHash)} target="_blank" rel="noreferrer">
                  View on explorer
                </Link>
              </Button>
            </div>
          </div>
        )}

        {initTxHash && (
          <div className="rounded-xl border border-border/60 bg-muted/10 p-4 text-sm">
            <div className="font-semibold">Yield vault initialized</div>
            <div className="text-muted-foreground">
              Vault resources are now live on Movement testnet.
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs">
                {formatShortHash(initTxHash)}
              </span>
              <Button asChild size="sm" variant="ghost">
                <Link
                  href={explorerTxUrl(initTxHash)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on explorer
                </Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
