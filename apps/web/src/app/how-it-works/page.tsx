"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  Layers,
  Lock,
  Radio,
  SearchCode,
  Split,
  Zap,
} from "lucide-react";
import {
  STELLAR_CONFIG,
  explorerContractUrl,
  explorerTxUrl,
  truncateAddress,
} from "@/lib/stellar/config";
import { fetchProtocolStats } from "@/lib/stellar/contract";
import type { ProtocolStats } from "@/lib/stellar/types";

const VERIFIED_PROOFS = [
  {
    label: "Soroban Contract Deployment",
    tx: "ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea",
    tag: "19.8 KB WASM",
  },
  {
    label: "Rail A Atomic Checkout (Receipt #1)",
    tx: "b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6",
    tag: "25 XLM Split 70/20/10",
  },
  {
    label: "Rail B Direct Wallet Transfer",
    tx: "8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a",
    tag: "10 XLM Zero Memo",
  },
  {
    label: "Rail B Verified Split Settlement (Receipt #2)",
    tx: "85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea",
    tag: "10 XLM Split 80/20",
  },
];

export default function HowItWorksPage() {
  const [stats, setStats] = useState<ProtocolStats | null>(null);

  useEffect(() => {
    fetchProtocolStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="pb-14">
      {/* Centered Editorial Obsidian Header */}
      <div className="obsidian-hero text-white py-16 sm:py-20 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 text-center space-y-6">
          <div className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/15 px-4 py-1.5 text-sm font-semibold text-emerald-300">
            Stellar Protocol 30 Architecture
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.1] text-white">
            Simple on the Surface
            <br />
            <span className="text-emerald-400">CAP-0084</span> at the Core
          </h1>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto">
            One Soroban smart contract generates unlimited unique invoice
            addresses and splits incoming revenue across your team instantly
          </p>
          <div className="pt-2">
            <Link
              href="/inspector"
              className="inline-flex items-center gap-2 rounded-full bg-[#FAF9F5] hover:bg-emerald-300 text-slate-950 px-7 py-3.5 text-sm font-bold transition-colors"
            >
              <SearchCode className="h-4 w-4" />
              Open Address Inspector
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 sm:px-8 mt-12 space-y-10 text-left">
        {/* Telemetry Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Contract
            </div>
            <a
              href={explorerContractUrl(STELLAR_CONFIG.contractId)}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 font-mono text-sm font-bold text-indigo-600 hover:underline"
            >
              {truncateAddress(STELLAR_CONFIG.contractId, 6, 5)}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Links
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats?.totalLinks ?? "3"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Receipts
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats?.totalReceipts ?? "2"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rust Tests
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-emerald-700">
              14 / 14
            </div>
          </div>
        </div>

        {/* 4 Refined Architecture Pillars with Structured Icon Headers */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-elevated rounded-[24px] p-7 space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
                <Layers className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Virtual Addresses
                </div>
                <h2 className="text-lg font-bold text-slate-950">
                  One Contract Powers Unlimited Invoices
                </h2>
              </div>
            </div>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Each payment link gets a unique 64-bit ID encoded into a Protocol
              30 muxed contract address, removing the need to deploy a new
              contract per invoice.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <Split className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Exact Split Math
                </div>
                <h2 className="text-lg font-bold text-slate-950">
                  Zero Stroops Ever Left Behind
                </h2>
              </div>
            </div>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Split shares sum to 10,000 basis points using checked integer math.
              Any indivisible remainder routes deterministically to the primary
              recipient.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
                <Zap className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Rail A Atomic Checkout
                </div>
                <h2 className="text-lg font-bold text-slate-950">
                  Trustless Single Transaction Settlement
                </h2>
              </div>
            </div>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Hosted checkout payments execute a native CAP-0084 asset transfer
              and distribute payouts to every recipient inside one atomic
              transaction.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <Radio className="h-5 w-5" />
              </span>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Rail B Direct Wallet Transfers
                </div>
                <h2 className="text-lg font-bold text-slate-950">
                  RPC Event Verification and Ed25519 Proof
                </h2>
              </div>
            </div>
            <p className="text-[15px] text-slate-700 leading-relaxed">
              Direct transfers sent from external wallets are detected via
              Stellar RPC events, attested with Ed25519 signatures, and settled
              with replay protection.
            </p>
          </div>
        </div>

        {/* Verified On-Chain Proofs */}
        <section className="card-elevated rounded-[26px] p-7 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-stone-200/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                On-Chain Audit Trail
              </div>
              <h2 className="text-xl font-bold text-slate-950">
                Verified Testnet Transactions
              </h2>
            </div>
          </div>

          <div className="space-y-3">
            {VERIFIED_PROOFS.map((item) => (
              <div
                key={item.tx}
                className="box-inset rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[15px] font-bold text-slate-950">
                    {item.label}
                  </span>
                  <span className="font-mono text-xs font-bold bg-[#FAF9F5] border border-stone-300/70 text-slate-800 px-3 py-0.5 rounded-full">
                    {item.tag}
                  </span>
                </div>
                <a
                  href={explorerTxUrl(item.tx)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-sm font-bold text-indigo-600 hover:underline inline-flex items-center gap-1.5 shrink-0"
                >
                  {truncateAddress(item.tx, 8, 6)}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
