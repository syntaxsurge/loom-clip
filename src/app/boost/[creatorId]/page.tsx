"use client";

import { use, useEffect, useState } from "react";
import MainLayout from "@/app/layouts/MainLayout";
import useGetProfileByUserId from "@/app/hooks/useGetProfileByUserId";
import type { Profile } from "@/app/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import FlowLegend from "@/components/data-display/FlowLegend";
import { formatShortHash } from "@/lib/utils";
import YieldPanel from "@/features/yield/components/YieldPanel";
import { useUser } from "@/app/context/user";
import { isMovementAddress, normalizeMovementAddress } from "@/lib/movement/address";
import { resolveBoostTreasuryAddress } from "@/lib/movement/treasury";

type BoostPageProps = {
  params: Promise<{ creatorId: string }>;
};

export default function BoostPage({ params }: BoostPageProps) {
  const { creatorId } = use(params);
  const userContext = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const boostTreasury = resolveBoostTreasuryAddress();

  useEffect(() => {
    if (!creatorId || !isMovementAddress(creatorId)) {
      setError("Invalid creator address.");
      setStatus("error");
      return;
    }

    let isMounted = true;
    setStatus("loading");
    setError(null);

    (async () => {
      try {
        const profileResult = await useGetProfileByUserId(creatorId);

        if (!isMounted) return;

        setProfile(profileResult);
        setStatus("ready");
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : "Failed to load creator vault.");
        setStatus("error");
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [creatorId]);

  const normalizedCreator = isMovementAddress(creatorId)
    ? normalizeMovementAddress(creatorId)
    : creatorId;
  const creatorLabel = profile?.name ?? formatShortHash(normalizedCreator);

  return (
    <MainLayout>
      <div className="w-full px-4 pb-24 pt-[100px] lg:pr-0">
        <div className="mx-auto w-full max-w-5xl space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">Boost {creatorLabel}</h1>
            <p className="text-sm text-muted-foreground">
              Send MOVE to support the creator and record an on-chain boost receipt.
            </p>
          </div>

          <FlowLegend active="boost" />

          {status === "error" && (
            <Alert variant="destructive">
              <AlertTitle>Unable to load boost vault</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {status === "loading" && (
            <Alert variant="info">
              <AlertTitle>Loading boost vault</AlertTitle>
              <AlertDescription>
                Fetching creator profile and vault status from Convex.
              </AlertDescription>
            </Alert>
          )}

          {status === "ready" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Boost routing</CardTitle>
                  <CardDescription>
                    Boosts route to the Movement treasury and log an on-chain receipt.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Creator wallet</span>
                    <span className="font-mono text-xs">
                      {formatShortHash(normalizedCreator)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Treasury address</span>
                    <span className="font-mono text-xs">
                      {boostTreasury ? formatShortHash(boostTreasury) : "—"}
                    </span>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground">
                    MOVE boosts are recorded on-chain and surfaced in the creator
                    leaderboard once confirmed.
                  </div>
                </CardContent>
              </Card>

              <YieldPanel
                treasuryAddress={boostTreasury ?? undefined}
                kind="boostDeposit"
                creatorId={normalizedCreator}
                title={`Boost ${creatorLabel}`}
                description="Send MOVE to the boost treasury and log a boost receipt."
                yieldSourceCopy="Boosts are recorded on Movement testnet and reflected in on-chain activity once confirmed."
                receiptTitle="Boost receipt"
                receiptDescription="Latest boost deposit for this creator."
                ctaLabel="Boost with MOVE"
              />
            </>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
