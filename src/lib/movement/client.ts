import {
  AccountAuthenticatorEd25519,
  Aptos,
  AptosConfig,
  Ed25519PublicKey,
  Ed25519Signature,
  Network,
  generateSigningMessageForTransaction,
} from "@aptos-labs/ts-sdk";
import type { MoveStructId } from "@aptos-labs/ts-sdk";
import type { InputTransactionData } from "@aptos-labs/wallet-adapter-core";
import { parseUnits, toHex } from "viem";
import { movementConfig } from "@/lib/movement/config";
import { normalizeMovementAddress } from "@/lib/movement/address";

const MOVE_COIN_TYPE = "0x1::aptos_coin::AptosCoin";
const MOVE_COIN_STORE = `0x1::coin::CoinStore<${MOVE_COIN_TYPE}>`;
const aptosClient = new Aptos(
  new AptosConfig({
    network: Network.CUSTOM,
    fullnode: movementConfig.fullnodeUrl,
  }),
);

export async function getMovementBalance(address: string): Promise<bigint | null> {
  const accountAddress = normalizeMovementAddress(address);
  const baseUrl = (
    process.env.MOVEMENT_FULLNODE_URL ?? movementConfig.fullnodeUrl
  ).replace(/\/$/, "");
  const resource = encodeURIComponent(MOVE_COIN_STORE);

  try {
    const res = await fetch(
      `${baseUrl}/accounts/${accountAddress}/resource/${resource}`,
      { cache: "no-store" },
    );
    if (res.status === 404) {
      return 0n;
    }
    if (!res.ok) {
      return null;
    }
    const payload = (await res.json()) as {
      data?: { coin?: { value?: string } };
    };
    const value = payload?.data?.coin?.value ?? "0";
    return BigInt(value);
  } catch {
    return null;
  }
}

export async function getYieldVaultStatus(): Promise<boolean> {
  if (!movementConfig.packageAddress) {
    return false;
  }

  const accountAddress = normalizeMovementAddress(movementConfig.packageAddress);
  const resourceType = `${accountAddress}::yield_vault::Vault<${MOVE_COIN_TYPE}>` as MoveStructId;

  try {
    await aptosClient.getAccountResource({
      accountAddress,
      resourceType,
    });
    return true;
  } catch {
    return false;
  }
}

export type YieldVaultPosition = {
  owner: string;
  shares: bigint;
  totalShares: bigint;
  totalAssets: bigint;
  estimatedAssets: bigint;
};

type SignRawHashFunction = (params: {
  address: string;
  chainType: "aptos";
  hash: `0x${string}`;
}) => Promise<{ signature: string }>;

type SignAndSubmitFunction = (input: InputTransactionData) => Promise<{ hash: string }>;

type EntryFunctionId = `${string}::${string}::${string}`;

const transferFunction: EntryFunctionId = "0x1::aptos_account::transfer";

const normalizePublicKey = (publicKeyHex: string) => {
  let cleaned = publicKeyHex.trim();
  if (cleaned.startsWith("0x")) {
    cleaned = cleaned.slice(2);
  }
  if (cleaned.length === 66 && cleaned.startsWith("00")) {
    cleaned = cleaned.slice(2);
  }
  return cleaned;
};

const normalizeSignature = (signature: string) => {
  if (signature.startsWith("0x")) {
    return signature.slice(2);
  }
  return signature;
};

const requirePackageAddress = () => {
  if (!movementConfig.packageAddress) {
    throw new Error("Missing Movement package address.");
  }
  return movementConfig.packageAddress;
};

async function viewBigInt(params: {
  functionId: EntryFunctionId;
  typeArguments: string[];
  functionArguments: Array<string | number | bigint>;
}): Promise<bigint> {
  const [value] = await aptosClient.view({
    payload: {
      function: params.functionId,
      typeArguments: params.typeArguments,
      functionArguments: params.functionArguments,
    },
  });

  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(value);
  return BigInt(String(value));
}

export async function getYieldVaultPosition(
  ownerAddress: string,
): Promise<YieldVaultPosition | null> {
  if (!movementConfig.packageAddress) {
    return null;
  }

  const owner = normalizeMovementAddress(ownerAddress);
  const packageAddress = requirePackageAddress();

  try {
    const [shares, totalShares, totalAssets] = await Promise.all([
      viewBigInt({
        functionId: `${packageAddress}::yield_vault::shares_of` as EntryFunctionId,
        typeArguments: [MOVE_COIN_TYPE],
        functionArguments: [owner],
      }),
      viewBigInt({
        functionId: `${packageAddress}::yield_vault::total_shares` as EntryFunctionId,
        typeArguments: [MOVE_COIN_TYPE],
        functionArguments: [],
      }),
      viewBigInt({
        functionId: `${packageAddress}::yield_vault::total_assets` as EntryFunctionId,
        typeArguments: [MOVE_COIN_TYPE],
        functionArguments: [],
      }),
    ]);

    const estimatedAssets =
      totalShares > 0n && shares > 0n ? (shares * totalAssets) / totalShares : 0n;

    return {
      owner,
      shares,
      totalShares,
      totalAssets,
      estimatedAssets,
    };
  } catch {
    return null;
  }
}

async function submitMovementEntryPrivy(input: {
  sender: string;
  publicKey: string;
  signRawHash: SignRawHashFunction;
  functionId: EntryFunctionId;
  typeArguments: string[];
  functionArguments: Array<string | number | bigint>;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);

  const rawTxn = await aptosClient.transaction.build.simple({
    sender,
    data: {
      function: input.functionId,
      typeArguments: input.typeArguments,
      functionArguments: input.functionArguments,
    },
  });

  const message = generateSigningMessageForTransaction(rawTxn);
  const { signature } = await input.signRawHash({
    address: sender,
    chainType: "aptos",
    hash: toHex(message),
  });

  const senderAuthenticator = new AccountAuthenticatorEd25519(
    new Ed25519PublicKey(normalizePublicKey(input.publicKey)),
    new Ed25519Signature(normalizeSignature(signature)),
  );

  const committed = await aptosClient.transaction.submit.simple({
    transaction: rawTxn,
    senderAuthenticator,
  });

  const executed = await aptosClient.waitForTransaction({
    transactionHash: committed.hash,
  });

  return { hash: committed.hash, success: executed.success };
}

async function submitMovementEntryNative(input: {
  sender: string;
  signAndSubmitTransaction: SignAndSubmitFunction;
  functionId: EntryFunctionId;
  typeArguments: string[];
  functionArguments: Array<string | number | bigint>;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);

  const response = await input.signAndSubmitTransaction({
    sender,
    data: {
      function: input.functionId,
      typeArguments: input.typeArguments,
      functionArguments: input.functionArguments,
    },
  });

  const executed = await aptosClient.waitForTransaction({
    transactionHash: response.hash,
  });

  return { hash: response.hash, success: executed.success };
}

export async function submitMovementTransferPrivy(input: {
  sender: string;
  recipient: string;
  amount: string;
  publicKey: string;
  signRawHash: SignRawHashFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const recipient = normalizeMovementAddress(input.recipient);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  return await submitMovementEntryPrivy({
    sender,
    publicKey: input.publicKey,
    signRawHash: input.signRawHash,
    functionId: transferFunction,
    typeArguments: [],
    functionArguments: [recipient, amount],
  });
}

export async function submitMovementTransferNative(input: {
  sender: string;
  recipient: string;
  amount: string;
  signAndSubmitTransaction: SignAndSubmitFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const recipient = normalizeMovementAddress(input.recipient);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  return await submitMovementEntryNative({
    sender,
    signAndSubmitTransaction: input.signAndSubmitTransaction,
    functionId: transferFunction,
    typeArguments: [],
    functionArguments: [recipient, amount],
  });
}

export async function submitYieldDepositPrivy(input: {
  sender: string;
  amount: string;
  publicKey: string;
  signRawHash: SignRawHashFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryPrivy({
    sender,
    publicKey: input.publicKey,
    signRawHash: input.signRawHash,
    functionId: `${packageAddress}::yield_vault::deposit` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [sender, amount],
  });
}

export async function submitYieldInitPrivy(input: {
  sender: string;
  publicKey: string;
  signRawHash: SignRawHashFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryPrivy({
    sender,
    publicKey: input.publicKey,
    signRawHash: input.signRawHash,
    functionId: `${packageAddress}::yield_vault::init` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [],
  });
}

export async function submitYieldWithdrawPrivy(input: {
  sender: string;
  amount: string;
  publicKey: string;
  signRawHash: SignRawHashFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryPrivy({
    sender,
    publicKey: input.publicKey,
    signRawHash: input.signRawHash,
    functionId: `${packageAddress}::yield_vault::withdraw` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [sender, amount],
  });
}

export async function submitYieldDepositNative(input: {
  sender: string;
  amount: string;
  signAndSubmitTransaction: SignAndSubmitFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryNative({
    sender,
    signAndSubmitTransaction: input.signAndSubmitTransaction,
    functionId: `${packageAddress}::yield_vault::deposit` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [sender, amount],
  });
}

export async function submitYieldInitNative(input: {
  sender: string;
  signAndSubmitTransaction: SignAndSubmitFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryNative({
    sender,
    signAndSubmitTransaction: input.signAndSubmitTransaction,
    functionId: `${packageAddress}::yield_vault::init` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [],
  });
}

export async function submitYieldWithdrawNative(input: {
  sender: string;
  amount: string;
  signAndSubmitTransaction: SignAndSubmitFunction;
}): Promise<{ hash: string; success: boolean }> {
  const sender = normalizeMovementAddress(input.sender);
  const amount = parseUnits(input.amount, movementConfig.assetDecimals);
  const packageAddress = requirePackageAddress();

  return await submitMovementEntryNative({
    sender,
    signAndSubmitTransaction: input.signAndSubmitTransaction,
    functionId: `${packageAddress}::yield_vault::withdraw` as EntryFunctionId,
    typeArguments: [MOVE_COIN_TYPE],
    functionArguments: [sender, amount],
  });
}
