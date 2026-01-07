import MainLayout from "@/app/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";
import {
  explorerAccountUrl,
  explorerBaseUrl,
  movementConfig,
} from "@/lib/movement/config";
import {
  resolveBoostTreasuryAddress,
  resolveSponsorTreasuryAddress,
  resolveYieldTreasuryAddress,
} from "@/lib/movement/treasury";
import ContractAddressList from "./ContractAddressList";
import type { ContractAddressGroup } from "./types";

const treasuryEntries = [
  {
    id: "yield-treasury",
    name: "Yield treasury",
    address: resolveYieldTreasuryAddress(),
    description:
      "Primary treasury address for yield deposits on Movement testnet.",
    tags: ["Yield", "Treasury"],
  },
  {
    id: "boost-treasury",
    name: "Boost treasury",
    address: resolveBoostTreasuryAddress(),
    description:
      "Receives creator boost deposits and powers leaderboard aggregation.",
    tags: ["Boost", "Treasury"],
  },
  {
    id: "sponsor-treasury",
    name: "Sponsor treasury",
    address: resolveSponsorTreasuryAddress(),
    description:
      "Receives sponsorship deposits and routes protocol fees on Movement.",
    tags: ["Sponsor", "Treasury"],
  },
] as const;

export default function ContractAddressesPage() {
  const explorerLabel = movementConfig.explorerBase.replace(/^https?:\/\//, "");
  const contractGroups: ContractAddressGroup[] = [
    {
      id: "treasuries",
      title: "Treasury addresses",
      description: "Movement accounts that receive boosts, yield, and sponsorships.",
      contracts: treasuryEntries
        .filter((entry) => Boolean(entry.address))
        .map((entry) => ({
          id: entry.id,
          name: entry.name,
          address: entry.address ?? "-",
          description: entry.description,
          tags: [...entry.tags],
          explorerUrl: entry.address
            ? explorerAccountUrl(entry.address)
            : explorerBaseUrl(),
        })),
    },
  ];
  const totalContracts = contractGroups.reduce(
    (sum, group) => sum + group.contracts.length,
    0,
  );

  return (
    <MainLayout>
      <div className="w-full px-4 pb-24 pt-[100px] lg:pr-0">
        <div className="mx-auto w-full max-w-6xl space-y-8">
          <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-[color:var(--brand-accent-soft)] via-white to-white shadow-sm dark:from-[rgba(246,157,4,0.16)] dark:via-black dark:to-black">
            <div className="pointer-events-none absolute -right-20 top-0 h-48 w-48 rounded-full bg-[color:var(--brand-accent-soft)] blur-3xl" />
            <div className="relative space-y-6 p-6 sm:p-10">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="space-y-3">
                  <Badge variant="warning">Movement Testnet</Badge>
                  <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                    Treasury addresses
                  </h1>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    Explore Movement treasury accounts powering LoomClip. Copy
                    addresses instantly, review their roles, and jump straight to
                    the explorer for on-chain verification.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>{totalContracts} tracked addresses</span>
                    <span>Chain ID {movementConfig.chainId}</span>
                  </div>
                </div>
                <div className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-md">
                  <div className="rounded-2xl border border-border/60 bg-white/80 p-4 text-sm shadow-sm backdrop-blur dark:bg-black/40">
                    <div className="text-xs uppercase text-muted-foreground">
                      Explorer
                    </div>
                    <a
                      href={explorerBaseUrl()}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block text-sm font-semibold text-[color:var(--brand-accent)] hover:underline"
                    >
                      {explorerLabel}
                    </a>
                    <div className="mt-1 text-xs text-muted-foreground">
                      View on-chain activity and confirmations.
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border/60 bg-white/80 p-4 text-sm shadow-sm backdrop-blur dark:bg-black/40">
                    <div className="text-xs uppercase text-muted-foreground">
                      Network
                    </div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      Movement Testnet
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      MOVE testnet treasuries used for LoomClip flows.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <ContractAddressList groups={contractGroups} />
        </div>
      </div>
    </MainLayout>
  );
}
