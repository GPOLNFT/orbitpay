import { NextRequest, NextResponse } from "next/server";
import {
  Address,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "@/lib/stellar/config";
import { checkTxSettled } from "@/lib/stellar/contract";
import type { DetectedMuxedDeposit } from "@/lib/stellar/types";

export const dynamic = "force-dynamic";

const EVENTS_CACHE = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      latestLedger: number;
      scannedFromLedger: number;
      deposits: DetectedMuxedDeposit[];
    };
  }
>();
const CACHE_TTL_MS = 15_000;

function extractMuxedTransferData(val: xdr.ScVal): {
  amount: string;
  muxedId: string;
} | null {
  try {
    const native = scValToNative(val);
    if (
      native &&
      typeof native === "object" &&
      "amount" in native &&
      "to_muxed_id" in native
    ) {
      const amount = BigInt(native.amount).toString();
      const muxedId = BigInt(native.to_muxed_id).toString();
      return { amount, muxedId };
    }
  } catch {
    return null;
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const muxedIdFilter = request.nextUrl.searchParams.get("muxedId")?.trim();
    const bypassCache = request.nextUrl.searchParams.get("fresh") === "1";
    const tokenParam =
      request.nextUrl.searchParams.get("token")?.trim() ||
      STELLAR_CONFIG.xlmSacId;
    const contractId = STELLAR_CONFIG.contractId;

    if (!contractId) {
      return NextResponse.json(
        { error: "Contract ID not configured." },
        { status: 500 }
      );
    }

    const cacheKey = `${tokenParam}|${muxedIdFilter || "all"}`;
    const cached = !bypassCache ? EVENTS_CACHE.get(cacheKey) : undefined;
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.payload, {
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
        },
      });
    }

    const server = new rpc.Server(STELLAR_CONFIG.rpcUrl, { allowHttp: false });
    const latest = await server.getLatestLedger();
    // Look back ~10,000 ledgers (~14 hours) to surface older direct W... deposits
    const startLedger = Math.max(1, latest.sequence - 10000);

    // Fetch SAC transfer events targeting our OrbitPay contract
    const transferSym = nativeToScVal("transfer", { type: "symbol" }).toXDR(
      "base64"
    );
    const targetAddr = new Address(contractId).toScVal().toXDR("base64");

    const [sacEventsResp, orbitEventsResp] = await Promise.all([
      server.getEvents({
        startLedger,
        filters: [
          {
            type: "contract",
            contractIds: [tokenParam],
            topics: [[transferSym, "*", targetAddr, "*"]],
          },
        ],
        limit: 100,
      }),
      server.getEvents({
        startLedger,
        filters: [
          {
            type: "contract",
            contractIds: [contractId],
          },
        ],
        limit: 100,
      }),
    ]);

    // Identify transactions that already executed LinkPaidEvent inside OrbitPay (Rail A atomic checkouts)
    // and track DirectRefundEvent signatures so refunded deposits are labeled "Refunded" instead of "Split Complete".
    const atomicPaidTxHashes = new Set<string>();
    const refundedKeys = new Set<string>();
    for (const ev of orbitEventsResp.events || []) {
      try {
        const topic0 = ev.topic?.[0] ? scValToNative(ev.topic[0]) : null;
        if (topic0 === "link_paid_event" && ev.txHash) {
          atomicPaidTxHashes.add(ev.txHash);
        } else if (topic0 === "direct_refund_event" && ev.value) {
          const val = scValToNative(ev.value);
          if (val && typeof val === "object") {
            const mId = "muxed_id" in val ? BigInt(val.muxed_id).toString() : "";
            const amt = "amount" in val ? BigInt(val.amount).toString() : "";
            const rTo = "refund_to" in val ? String(val.refund_to) : "";
            if (mId && amt) {
              refundedKeys.add(`${mId}|${rTo}|${amt}`);
            }
          }
        }
      } catch {
        // ignore unparseable event
      }
    }

    const deposits: DetectedMuxedDeposit[] = [];

    for (const ev of sacEventsResp.events || []) {
      if (!ev.txHash) continue;
      // Skip Rail A atomic checkouts (those already settled inside pay_muxed!)
      if (atomicPaidTxHashes.has(ev.txHash)) continue;

      const parsed = extractMuxedTransferData(ev.value);
      if (!parsed) continue;
      if (muxedIdFilter && parsed.muxedId !== muxedIdFilter) continue;

      let fromAddr: string | null = null;
      try {
        if (ev.topic && ev.topic.length >= 2) {
          fromAddr = String(scValToNative(ev.topic[1]));
        }
      } catch {
        fromAddr = null;
      }

      const settled = await checkTxSettled(ev.txHash).catch(() => false);
      const refunded =
        settled &&
        refundedKeys.has(`${parsed.muxedId}|${fromAddr || ""}|${parsed.amount}`);

      deposits.push({
        txHash: ev.txHash,
        ledger: ev.ledger,
        ledgerClosedAt: ev.ledgerClosedAt,
        token: tokenParam,
        from: fromAddr,
        toContract: contractId,
        muxedId: parsed.muxedId,
        amount: parsed.amount,
        settled,
        refunded,
      });
    }

    deposits.sort((a, b) => b.ledger - a.ledger);

    const payload = {
      latestLedger: latest.sequence,
      scannedFromLedger: startLedger,
      deposits,
    };
    EVENTS_CACHE.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": bypassCache
          ? "no-store"
          : "public, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to query RPC events.",
      },
      { status: 500 }
    );
  }
}
