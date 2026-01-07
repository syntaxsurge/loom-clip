import {
  isMovementAddress,
  normalizeMovementAddress,
} from "../../src/lib/movement/address";

export function requireMovementAddress(value: string, label: string) {
  if (!isMovementAddress(value)) {
    throw new Error(`Invalid ${label}.`);
  }
  return normalizeMovementAddress(value);
}

export function optionalMovementAddress(
  value: string | undefined,
  label: string,
) {
  if (!value) return undefined;
  return requireMovementAddress(value, label);
}
