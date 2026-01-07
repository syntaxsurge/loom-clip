const MOVEMENT_ADDRESS_REGEX = /^0x[0-9a-fA-F]{1,64}$/;

export function isMovementAddress(value: string): boolean {
  return MOVEMENT_ADDRESS_REGEX.test(value);
}

export function normalizeMovementAddress(value: string): `0x${string}` {
  if (!isMovementAddress(value)) {
    throw new Error("Invalid Movement address.");
  }
  const hex = value.slice(2).toLowerCase().padStart(64, "0");
  return `0x${hex}` as `0x${string}`;
}
