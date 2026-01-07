import { requirePublicEnv } from "@/lib/env/public";
import { isMovementAddress, normalizeMovementAddress } from "@/lib/movement/address";

const DEFAULT_CHAIN_ID = 250;
const DEFAULT_FULLNODE_URL = "https://testnet.movementnetwork.xyz/v1";
const DEFAULT_FAUCET_URL = "https://faucet.testnet.movementnetwork.xyz/";
const DEFAULT_FAUCET_UI_URL = "https://faucet.movementnetwork.xyz/";
const DEFAULT_EXPLORER_BASE = "https://explorer.movementnetwork.xyz";
const DEFAULT_EXPLORER_NETWORK = "bardock testnet";

const rawChainId =
  process.env.NEXT_PUBLIC_MOVEMENT_CHAIN_ID ?? String(DEFAULT_CHAIN_ID);
const parsedChainId = Number(rawChainId);

if (!Number.isFinite(parsedChainId)) {
  throw new Error("Invalid Movement chain ID.");
}

const explorerBase = requirePublicEnv(
  process.env.NEXT_PUBLIC_MOVEMENT_EXPLORER_BASE ?? DEFAULT_EXPLORER_BASE,
  "NEXT_PUBLIC_MOVEMENT_EXPLORER_BASE",
).replace(/\/$/, "");
const explorerNetwork =
  process.env.NEXT_PUBLIC_MOVEMENT_EXPLORER_NETWORK?.trim() ??
  DEFAULT_EXPLORER_NETWORK;
const explorerNetworkQuery = explorerNetwork
  ? new URLSearchParams({ network: explorerNetwork }).toString()
  : "";

const rawPackageAddress = process.env.NEXT_PUBLIC_MOVEMENT_PACKAGE_ADDRESS?.trim();
const packageAddress =
  rawPackageAddress && isMovementAddress(rawPackageAddress)
    ? normalizeMovementAddress(rawPackageAddress)
    : null;

export const movementConfig = {
  chainId: parsedChainId,
  fullnodeUrl:
    process.env.NEXT_PUBLIC_MOVEMENT_FULLNODE_URL ?? DEFAULT_FULLNODE_URL,
  faucetUrl: process.env.NEXT_PUBLIC_MOVEMENT_FAUCET_URL ?? DEFAULT_FAUCET_URL,
  faucetUiUrl:
    process.env.NEXT_PUBLIC_MOVEMENT_FAUCET_UI_URL ?? DEFAULT_FAUCET_UI_URL,
  explorerBase,
  packageAddress,
  assetSymbol: "MOVE",
  assetDecimals: 8,
} as const;

function withExplorerNetwork(url: string) {
  if (!explorerNetworkQuery) {
    return url;
  }

  return `${url}${url.includes("?") ? "&" : "?"}${explorerNetworkQuery}`;
}

export function explorerBaseUrl() {
  return withExplorerNetwork(movementConfig.explorerBase);
}

export function explorerTxUrl(txHash: string) {
  return withExplorerNetwork(`${movementConfig.explorerBase}/txn/${txHash}`);
}

export function explorerAccountUrl(address: string) {
  return withExplorerNetwork(
    `${movementConfig.explorerBase}/account/${address}`,
  );
}
