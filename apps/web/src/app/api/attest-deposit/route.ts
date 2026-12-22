import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { StrKey, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "@/lib/stellar/config";
import { fetchPaymentLink } from "@/lib/stellar/contract";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const ATTESTATION_DOMAIN = "ORBITPAY_DIRECT_V1";
const REFUND_DOMAIN = "ORBITPAY_REFUND_V1";
const ED25519_PKCS8_PREFIX = Buffer.from(
  "302e020100300506032b657004220420",
  "hex"
);

function u64ToBEBytes(val: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(val, 0);
  return buf;
}

function i128ToBEBytes(val: bigint): Buffer {
  const buf = Buffer.alloc(16);
  const high = val >> 64n;
  const low = val & 0xffffffffffffffffn;
  buf.writeBigInt64BE(high, 0);
  buf.writeBigUInt64BE(low, 8);
  return buf;
}

function buildAttestationMessage(params: {
  contractId: string;
  muxedId: bigint;
  tokenId: string;
  amount: bigint;
  payer: string | null;
  txHashHex: string;
}): Buffer {
  const payerTag = params.payer
    ? Buffer.concat([Buffer.from([1]), Buffer.from(params.payer, "ascii")])
    : Buffer.from([0]);

  return Buffer.concat([
    Buffer.from(ATTESTATION_DOMAIN, "ascii"),
    Buffer.from(params.contractId, "ascii"),
    u64ToBEBytes(params.muxedId),
    Buffer.from(params.tokenId, "ascii"),
    i128ToBEBytes(params.amount),
    payerTag,
    Buffer.from(params.txHashHex, "hex"),
  ]);
}

function buildRefundMessage(params: {
  contractId: string;
  muxedId: bigint;
  tokenId: string;
  amount: bigint;
  refundTo: string;
  txHashHex: string;
}): Buffer {
  return Buffer.concat([
    Buffer.from(REFUND_DOMAIN, "ascii"),
    Buffer.from(params.contractId, "ascii"),
    u64ToBEBytes(params.muxedId),
    Buffer.from(params.tokenId, "ascii"),
    i128ToBEBytes(params.amount),
    Buffer.from(params.refundTo, "ascii"),
    Buffer.from(params.txHashHex, "hex"),
  ]);
}

function encodeContractIdField(
  rawId: xdr.ContractEvent["contractId"]
): string | null {
  if (!rawId) return null;
  if (typeof rawId === "string") return rawId;
  if (rawId instanceof Uint8Array || Buffer.isBuffer(rawId)) {
    return StrKey.encodeContract(Buffer.from(rawId));
  }
  const asObj = rawId as { value?: Uint8Array; toJSON?: () => unknown };
  if (asObj.value instanceof Uint8Array) {
    return StrKey.encodeContract(Buffer.from(asObj.value));
  }
  if (typeof asObj.toJSON === "function") {
    const j = asObj.toJSON();
    if (typeof j === "string" && StrKey.isValidContract(j)) return j;
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rl = checkRateLimit(`attest:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const secretHex = process.env.ORBITPAY_ATTESTOR_SECRET_HEX?.trim();
    const contractId = STELLAR_CONFIG.contractId;

    if (!secretHex || secretHex.length !== 64) {
      return NextResponse.json(
        { error: "Server attestor key is not configured." },
        { status: 500 }
      );
    }
    if (!contractId) {
      return NextResponse.json(
        { error: "Contract ID not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const txHash = String(body?.txHash || "")
      .trim()
      .toLowerCase();
    const expectedMuxedId = String(body?.muxedId || "").trim();
    const mode = body?.mode === "refund" ? "refund" : "settle";

    if (!/^[0-9a-f]{64}$/.test(txHash)) {
      return NextResponse.json(
        { error: "Invalid 64-character hex transaction hash." },
        { status: 400 }
      );
    }

    const server = new rpc.Server(STELLAR_CONFIG.rpcUrl, { allowHttp: false });
    const txInfo = await server.getTransaction(txHash);

    if (txInfo.status !== "SUCCESS") {
      return NextResponse.json(
        {
          error: `Transaction ${txHash} is not in SUCCESS status (${txInfo.status}).`,
        },
        { status: 400 }
      );
    }

    const contractEvents: xdr.ContractEvent[] = (
      txInfo.events?.contractEventsXdr || []
    ).flat();

    let totalMatchedAmount = 0n;
    let matchedTokenId: string | null = null;
    let matchedFrom: string | null = null;
    let matchedMuxedId: bigint | null = null;
    const atomicPaidMuxedIds = new Set<string>();

    for (const ev of contractEvents) {
      const evContract = encodeContractIdField(ev.contractId);
      const bodyV0 = ev.body.v0;
      if (!bodyV0) continue;
      const topics = bodyV0.topics;
      if (!topics || topics.length === 0) continue;

      let topic0: unknown = null;
      try {
        topic0 = scValToNative(topics[0]);
      } catch {
        continue;
      }

      // Track exact muxed_id settled atomically in this TX (avoids batch TX false positives)
      if (evContract === contractId && topic0 === "link_paid_event" && topics.length >= 2) {
        try {
          atomicPaidMuxedIds.add(BigInt(scValToNative(topics[1])).toString());
        } catch {
          // ignore
        }
      }

      if (topic0 === "transfer" && topics.length >= 3 && evContract) {
        try {
          const fromAddr = String(scValToNative(topics[1]));
          const toAddr = String(scValToNative(topics[2]));
          const data = scValToNative(bodyV0.data);
          if (
            toAddr === contractId &&
            data &&
            typeof data === "object" &&
            "amount" in data &&
            "to_muxed_id" in data
          ) {
            const foundMuxedId = BigInt(data.to_muxed_id);
            const foundAmount = BigInt(data.amount);
            if (
              foundAmount > 0n &&
              (!expectedMuxedId || foundMuxedId.toString() === expectedMuxedId)
            ) {
              if (matchedMuxedId === null || matchedMuxedId === foundMuxedId) {
                matchedMuxedId = foundMuxedId;
                matchedTokenId = evContract;
                matchedFrom = fromAddr;
                totalMatchedAmount += foundAmount;
              }
            }
          }
        } catch {
          // ignore non-matching event
        }
      }
    }

    if (
      matchedMuxedId !== null &&
      atomicPaidMuxedIds.has(matchedMuxedId.toString())
    ) {
      return NextResponse.json(
        {
          error:
            "This deposit already settled atomically inside pay_muxed.",
        },
        { status: 409 }
      );
    }

    if (
      matchedMuxedId === null ||
      !matchedTokenId ||
      totalMatchedAmount <= 0n
    ) {
      return NextResponse.json(
        {
          error:
            "No matching CAP-0084 SAC transfer with to_muxed_id found in this transaction.",
        },
        { status: 404 }
      );
    }

    const privateKey = crypto.createPrivateKey({
      key: Buffer.concat([ED25519_PKCS8_PREFIX, Buffer.from(secretHex, "hex")]),
      format: "der",
      type: "pkcs8",
    });

    if (mode === "refund") {
      if (!matchedFrom) {
        return NextResponse.json(
          { error: "Original sender address not found on deposit event." },
          { status: 400 }
        );
      }

      const existingLink = await fetchPaymentLink(matchedMuxedId.toString());
      if (existingLink) {
        const nowSec = Math.floor(Date.now() / 1000);
        const notExpired =
          existingLink.expiresAt === 0 || nowSec <= existingLink.expiresAt;
        if (existingLink.status === "Active" && notExpired) {
          return NextResponse.json(
            {
              error:
                "Cannot refund while the payment link is still Active. Use Settle Split instead.",
            },
            { status: 409 }
          );
        }
      }
      const refundMsg = buildRefundMessage({
        contractId,
        muxedId: matchedMuxedId,
        tokenId: matchedTokenId,
        amount: totalMatchedAmount,
        refundTo: matchedFrom,
        txHashHex: txHash,
      });
      const signature = crypto.sign(null, refundMsg, privateKey);
      return NextResponse.json({
        mode: "refund",
        muxedId: matchedMuxedId.toString(),
        token: matchedTokenId,
        amount: totalMatchedAmount.toString(),
        refundTo: matchedFrom,
        depositTxHash: txHash,
        signatureHex: signature.toString("hex"),
      });
    }

    const message = buildAttestationMessage({
      contractId,
      muxedId: matchedMuxedId,
      tokenId: matchedTokenId,
      amount: totalMatchedAmount,
      payer: matchedFrom,
      txHashHex: txHash,
    });
    const signature = crypto.sign(null, message, privateKey);

    return NextResponse.json({
      mode: "settle",
      muxedId: matchedMuxedId.toString(),
      token: matchedTokenId,
      amount: totalMatchedAmount.toString(),
      payer: matchedFrom,
      depositTxHash: txHash,
      signatureHex: signature.toString("hex"),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to attest deposit.",
      },
      { status: 500 }
    );
  }
}
