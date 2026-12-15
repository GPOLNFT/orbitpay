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
    <div className="max-w-6xl mx-auto px-6 sm:px-8 py-12 space-y-8 text-left">
      <div className="space-y-1.5">
        <span className="text-sm font-mono font-semibold uppercase tracking-wider text-indigo-600">
          Protocol 30 · Developer Tool
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
          W… Address Inspector
        </h1>
        <p className="text-base text-slate-600 max-w-2xl">
          Decode any CAP-0084 <code className="font-mono text-sm">W…</code> address into its base contract ID, 64-bit muxed ID, and live OrbitPay link state.
        </p>
      </div>

      {/* Decoder */}
      <div className="card-elevated rounded-[26px] p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="text-base font-bold text-slate-950 flex items-center gap-2">
            <SearchCode className="h-5 w-5 text-indigo-600" />
            Decode CAP-0084 W… Address
          </label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Samples:</span>
            {samples.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() =>
                  setWInput(encodeWAddress(STELLAR_CONFIG.contractId, id))
                }
                className="font-mono text-sm font-semibold px-3 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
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
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 font-mono text-sm text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
        />

        {decodeErr && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">
            {decodeErr}
          </div>
        )}

        {decoded && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-indigo-700 font-bold">
                  Base Soroban Contract (32 bytes)
                </div>
                <div className="font-mono text-sm text-slate-950 break-all font-bold">
                  {decoded.contractId}
                </div>
                <a
                  href={explorerContractUrl(decoded.contractId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline pt-1"
                >
                  Open on Stellar Expert <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 space-y-2">
                <div className="text-xs font-mono uppercase text-emerald-700 font-bold">
                  Muxed Virtual ID (u64 Big-Endian)
                </div>
                <div className="font-mono text-3xl font-extrabold text-emerald-950 tabular-nums">
                  {decoded.muxedId}
                </div>
                <div className="text-sm font-mono text-emerald-800">
                  Hex: 0x{decoded.muxedIdBytesHex}
                </div>
              </div>
            </div>

            <div className="code-surface rounded-2xl p-5 space-y-2.5 font-mono text-sm">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>RAW 40-BYTE PAYLOAD (SEP-23 STRKEY)</span>
                <span>{decoded.byteLength} bytes</span>
              </div>
              <div className="break-all leading-relaxed">
                <span className="text-indigo-300">{decoded.contractBytesHex}</span>
                <span className="text-emerald-300 font-bold">
                  {decoded.muxedIdBytesHex}
                </span>
              </div>
            </div>

            {onChainLink && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-emerald-700">
                      Verified OrbitPay On-Chain Link Found
                    </div>
                    <div className="text-base font-bold text-slate-950 mt-0.5">
                      {onChainLink.title} ·{" "}
                      <span className="font-mono">
                        {onChainLink.amount === "0"
                          ? "Any Amount"
                          : `${stroopsToDisplay(onChainLink.amount)} XLM`}
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href={`/pay/${onChainLink.muxedId}`}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-5 py-2.5 text-sm font-bold shrink-0"
                >
                  Open Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reverse Encoder */}
      <div className="card-elevated rounded-[26px] p-7 space-y-5">
        <div className="flex items-center gap-2 text-base font-bold text-slate-950">
          <Binary className="h-5 w-5 text-indigo-600" />
          Encode Custom CAP-0084 W… Address
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Contract ID (C…)
            </label>
            <input
              type="text"
              value={encContract}
              onChange={(e) => setEncContract(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 font-mono text-sm text-slate-950"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              64-bit Muxed ID (u64)
            </label>
            <input
              type="text"
              value={encId}
              onChange={(e) => setEncId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 font-mono text-sm text-slate-950"
            />
          </div>
        </div>
        {encodeErr ? (
          <div className="text-sm text-rose-600">{encodeErr}</div>
        ) : (
          encodedResult && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-4">
              <span className="font-mono text-sm text-slate-950 break-all">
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
        <div className="max-w-6xl mx-auto px-6 py-16">
          <div className="card-elevated rounded-[26px] h-72 animate-pulse bg-slate-100" />
        </div>
      }
    >
      <InspectorContent />
    </Suspense>
  );
}
