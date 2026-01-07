import { Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";
import { getEnv } from "./env";

const DEFAULT_FULLNODE_URL = "https://testnet.movementnetwork.xyz/v1";

export function createMovementClient() {
  const fullnode =
    getEnv("MOVEMENT_FULLNODE_URL") ??
    getEnv("NEXT_PUBLIC_MOVEMENT_FULLNODE_URL") ??
    DEFAULT_FULLNODE_URL;

  return new Aptos(
    new AptosConfig({
      network: Network.TESTNET,
      fullnode,
    }),
  );
}
