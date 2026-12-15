import { NextRequest, NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const publicKey = String(body?.publicKey || "").trim();

    if (!StrKey.isValidEd25519PublicKey(publicKey)) {
      return NextResponse.json(
        { error: "Invalid Stellar G... public key." },
        { status: 400 }
      );
    }

    const res = await fetch(
      `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`,
      { method: "GET", cache: "no-store" }
    );

    if (res.ok) {
      return NextResponse.json({ funded: true, publicKey });
    }

    const text = await res.text();
    // Already funded accounts return 400 with "createAccountAlreadyExist"
    if (text.includes("createAccountAlreadyExist")) {
      return NextResponse.json({
        funded: true,
        alreadyFunded: true,
        publicKey,
      });
    }

    return NextResponse.json(
      { error: `Friendbot error (${res.status}): ${text.slice(0, 200)}` },
      { status: 502 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Friendbot request failed." },
      { status: 500 }
    );
  }
}
