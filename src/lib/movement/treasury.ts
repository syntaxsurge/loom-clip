import { isMovementAddress, normalizeMovementAddress } from "@/lib/movement/address";

export function resolveSponsorTreasuryAddress() {
  const raw = process.env.NEXT_PUBLIC_MOVEMENT_SPONSOR_TREASURY_ADDRESS;
  if (!raw || !isMovementAddress(raw)) return null;
  return normalizeMovementAddress(raw);
}

export function resolveBoostTreasuryAddress() {
  const raw = process.env.NEXT_PUBLIC_MOVEMENT_BOOST_TREASURY_ADDRESS;
  if (!raw || !isMovementAddress(raw)) return null;
  return normalizeMovementAddress(raw);
}

export function resolveYieldTreasuryAddress() {
  const raw = process.env.NEXT_PUBLIC_MOVEMENT_YIELD_TREASURY_ADDRESS;
  if (!raw || !isMovementAddress(raw)) return null;
  return normalizeMovementAddress(raw);
}
