"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowRight,
  Binary,
  CheckCircle2,
  ExternalLink,
  SearchCode,
} from "lucide-react";
import {
  STELLAR_CONFIG,
  explorerContractUrl,
  stroopsToDisplay,
} from "@/lib/stellar/config";
import {
  decodeWAddress,
  encodeWAddress,
  type DecodedWAddress,
} from "@/lib/stellar/muxed";
import { fetchPaymentLink } from "@/lib/stellar/contract";
import type { PaymentLink } from "@/lib/stellar/types";
import { CopyButton } from "@/components/CopyButton";

function InspectorContent() {
  const searchParams = useSearchParams();
  const initialW =
    searchParams.get("w") ||
    encodeWAddress(STELLAR_CONFIG.contractId, "100001");

  const [wInput, setWInput] = useState(initialW);
  const [decoded, setDecoded] = useState<DecodedWAddress | null>(null);
  const [decodeErr, setDecodeErr] = useState<string | null>(null);
  const [onChainLink, setOnChainLink] = useState<PaymentLink | null>(null);

  // Reverse Encoder state
  const [encContract, setEncContract] = useState<string>(STELLAR_CONFIG.contractId);
  const [encId, setEncId] = useState("100001");
  const [encodedResult, setEncodedResult] = useState<string>("");
  const [encodeErr, setEncodeErr] = useState<string | null>(null);

  useEffect(() => {
    setDecodeErr(null);
    setOnChainLink(null);
    try {
      const info = decodeWAddress(wInput);
      setDecoded(info);
      if (info.contractId === STELLAR_CONFIG.contractId) {
        fetchPaymentLink(info.muxedId)
          .then((l) => setOnChainLink(l))
          .catch(() => {});
      }
    } catch (err) {
      setDecoded(null);
      setDecodeErr(
        err instanceof Error ? err.message : "Invalid W… address."
      );
    }
  }, [wInput]);

  useEffect(() => {
    setEncodeErr(null);
    try {
      setEncodedResult(encodeWAddress(encContract.trim(), encId.trim()));
    } catch (err) {
      setEncodedResult("");
      setEncodeErr(err instanceof Error ? err.message : "Encoding error.");
    }
  }, [encContract, encId]);

  const samples = ["100001", "100002", "100003"];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-indigo-600">
          Protocol 30 · CAP-0084 Developer Utility
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mt-1">
          W… Muxed Contract Address Inspector
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Decode any Stellar CAP-0084 <code className="font-mono text-xs">W…</code> strkey into its 32-byte base contract ID (<code className="font-mono text-xs">C…</code>), 64-bit unsigned muxed ID, and live OrbitPay on-chain metadata.
        </p>
      </div>

      {/* Decoder Card */}
      <div className="card-elevated rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <SearchCode className="h-4 w-4 text-indigo-600" />
            Paste CAP-0084 W… Address to Decode
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Live samples:</span>
            {samples.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() =>
                  setWInput(encodeWAddress(STELLAR_CONFIG.contractId, id))
                }
                className="font-mono text-[11px] px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                #{id}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={wInput}
          onChange={(e) => setWInput(e.target.value)}
          placeholder="WD5MQNCPI..."
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
        />

        {decodeErr && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3">
            {decodeErr}
          </div>
        )}

        {decoded && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-1">
                <div className="text-[11px] font-mono uppercase text-indigo-700 font-semibold">
                  Base Soroban Contract (32 bytes · C…)
                </div>
                <div className="font-mono text-xs text-slate-950 break-all font-semibold">
                  {decoded.contractId}
                </div>
                <a
                  href={explorerContractUrl(decoded.contractId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:underline pt-1"
                >
                  Open on Stellar Expert <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1">
                <div className="text-[11px] font-mono uppercase text-emerald-700 font-semibold">
                  Muxed Virtual ID (8 bytes · u64 Big-Endian)
                </div>
                <div className="font-mono text-2xl font-extrabold text-emerald-950 tabular-nums">
                  {decoded.muxedId}
                </div>
                <div className="text-[11px] font-mono text-emerald-800/80">
                  Hex: 0x{decoded.muxedIdBytesHex}
                </div>
              </div>
            </div>

            <div className="code-surface rounded-2xl p-4 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>RAW 40-BYTE PAYLOAD (SEP-23 STRKEY)</span>
                <span>{decoded.byteLength} bytes total</span>
              </div>
              <div className="break-all leading-relaxed">
                <span className="text-indigo-300">{decoded.contractBytesHex}</span>
                <span className="text-emerald-300 font-bold">
                  {decoded.muxedIdBytesHex}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-[10px] pt-1 text-slate-400">
                <span>
                  <span className="inline-block h-2 w-2 rounded-full bg-indigo-400 mr-1.5" />
                  Bytes 0–31: Contract Hash
                </span>
                <span>
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 mr-1.5" />
                  Bytes 32–39: uint64 to_muxed_id
                </span>
              </div>
            </div>

            {onChainLink && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-emerald-700">
                      Verified OrbitPay On-Chain Link Found
                    </div>
                    <div className="font-bold text-slate-950">
                      {onChainLink.title} ·{" "}
                      <span className="font-mono">
                        {onChainLink.amount === "0"
                          ? "Open Amount"
                          : `${stroopsToDisplay(onChainLink.amount)} XLM`}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {onChainLink.splits.length} split recipients ·{" "}
                      {onChainLink.paidCount} payments settled
                    </div>
                  </div>
                </div>
                <Link
                  href={`/pay/${onChainLink.muxedId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-4 py-2 text-xs font-semibold shrink-0"
                >
                  Open Checkout
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reverse Encoder Tool */}
      <div className="card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
          <Binary className="h-4 w-4 text-indigo-600" />
          Encode Custom CAP-0084 W… Address
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Contract ID (C…)
            </label>
            <input
              type="text"
              value={encContract}
              onChange={(e) => setEncContract(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              64-bit Muxed ID (u64)
            </label>
            <input
              type="text"
              value={encId}
              onChange={(e) => setEncId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
            />
          </div>
        </div>
        {encodeErr ? (
          <div className="text-xs text-rose-600">{encodeErr}</div>
        ) : (
          encodedResult && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-slate-900 break-all">
                {encodedResult}
              </span>
              <CopyButton value={encodedResult} />
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function InspectorPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-16">
          <div className="card-elevated rounded-3xl h-72 animate-pulse bg-slate-100/70" />
        </div>
      }
    >
      <InspectorContent />
    </Suspense>
  );
}
