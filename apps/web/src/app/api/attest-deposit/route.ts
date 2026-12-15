import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { StrKey, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "@/lib/stellar/config";

export const dynamic = "force-dynamic";

const ATTESTATION_DOMAIN = "ORBITPAY_DIRECT_V1";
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
  txHashHex: string;
}): Buffer {
  return Buffer.concat([
    Buffer.from(ATTESTATION_DOMAIN, "ascii"),
    Buffer.from(params.contractId, "ascii"),
    u64ToBEBytes(params.muxedId),
    Buffer.from(params.tokenId, "ascii"),
    i128ToBEBytes(params.amount),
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
  // Handle wrapped ContractId / Hash objects from stellar-sdk v17 XDR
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

    let matchedTransfer: {
      tokenId: string;
      from: string | null;
      amount: bigint;
      muxedId: bigint;
    } | null = null;
    let alreadyAtomicPaid = false;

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

      if (evContract === contractId && topic0 === "link_paid_event") {
        alreadyAtomicPaid = true;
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
              !expectedMuxedId ||
              foundMuxedId.toString() === expectedMuxedId
            ) {
              matchedTransfer = {
                tokenId: evContract,
                from: fromAddr,
                amount: foundAmount,
                muxedId: foundMuxedId,
              };
            }
          }
        } catch {
          // ignore non-matching event
        }
      }
    }

    if (alreadyAtomicPaid) {
      return NextResponse.json(
        {
          error:
            "This transaction already settled atomically via Rail A (pay_muxed).",
        },
        { status: 409 }
      );
    }

    if (!matchedTransfer || matchedTransfer.amount <= 0n) {
      return NextResponse.json(
        {
          error:
            "No matching CAP-0084 SAC transfer with to_muxed_id found in this transaction.",
        },
        { status: 404 }
      );
    }

    const message = buildAttestationMessage({
      contractId,
      muxedId: matchedTransfer.muxedId,
      tokenId: matchedTransfer.tokenId,
      amount: matchedTransfer.amount,
      txHashHex: txHash,
    });

    const privateKey = crypto.createPrivateKey({
      key: Buffer.concat([ED25519_PKCS8_PREFIX, Buffer.from(secretHex, "hex")]),
      format: "der",
      type: "pkcs8",
    });

    const signature = crypto.sign(null, message, privateKey);

    return NextResponse.json({
      muxedId: matchedTransfer.muxedId.toString(),
      token: matchedTransfer.tokenId,
      amount: matchedTransfer.amount.toString(),
      payer: matchedTransfer.from,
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
