import { NextResponse } from "next/server";
import { isMovementAddress } from "@/lib/movement/address";
import { getMovementBalance } from "@/lib/movement/client";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address")?.trim() ?? "";

  if (!isMovementAddress(address)) {
    return NextResponse.json(
      { ok: false, error: "Invalid address." },
      { status: 400 },
    );
  }

  try {
    const balance = await getMovementBalance(address);
    return NextResponse.json({
      ok: true,
      balance: balance === null ? null : balance.toString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to fetch balance." },
      { status: 500 },
    );
  }
}
