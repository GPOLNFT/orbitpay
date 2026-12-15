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
    tag: "19.8 KB · SDK 30.0.0",
  },
  {
    label: "Rail A · Atomic W… Checkout (Receipt #1)",
    tx: "b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6",
    tag: "25 XLM → 17.5 / 5 / 2.5",
  },
  {
    label: "Rail B · Raw External W… Transfer",
    tx: "8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a",
    tag: "10 XLM · 0 Memo",
  },
  {
    label: "Rail B · Ed25519 Attested Split (Receipt #2)",
    tx: "85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea",
    tag: "10 XLM → 8 / 2",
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
    <div className="pb-14 text-left">
      {/* Unified Obsidian Technical Header (max-w-6xl) */}
      <div className="obsidian-hero text-white py-16 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-sm font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Methodology · Stellar Protocol 30 (Bell)
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.1] text-white">
              Simple on the surface.
              <br />
              <span className="text-emerald-400">CAP-0084</span> at the core.
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              One Soroban smart contract powers unlimited memo-less W… addresses and instant zero-loss revenue splits.
            </p>
          </div>
          <Link
            href="/inspector"
            className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-6 py-3.5 text-sm font-bold shrink-0 transition-colors"
          >
            <SearchCode className="h-4 w-4" />
            Open W… Byte Inspector
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 sm:px-8 mt-12 space-y-10">
        {/* Telemetry Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-sm font-semibold text-slate-500">Contract</div>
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
            <div className="text-sm font-semibold text-slate-500">W… Links</div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats?.totalLinks ?? "—"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-sm font-semibold text-slate-500">Receipts</div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats?.totalReceipts ?? "—"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-sm font-semibold text-slate-500">Rust Tests</div>
            <div className="mt-2 font-mono text-3xl font-bold text-emerald-700">
              14 / 14
            </div>
          </div>
        </div>

        {/* 4 Concise Pillars — Clean 15px Body Copy */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-elevated rounded-[24px] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600">
              <Layers className="h-4 w-4" />
              CAP-0084 Virtual Addresses
            </div>
            <h2 className="text-xl font-bold text-slate-950">
              1 Contract = 2⁶⁴ Unique W… Addresses
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              Every payment link gets a deterministic <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">u64</code> ID encoded into a SEP-23 <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">W…</code> address — zero extra contract deployments.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
              <Split className="h-4 w-4" />
              Zero-Loss Stroop Math
            </div>
            <h2 className="text-xl font-bold text-slate-950">
              0 Stroops Ever Trapped
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              Basis-point rules sum to exactly <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">10,000</code>. Indivisible remainder stroops route deterministically to the primary recipient.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600">
              <Zap className="h-4 w-4" />
              Rail A · Atomic Checkout
            </div>
            <h2 className="text-xl font-bold text-slate-950">
              Trustless Single-TX Settlement
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">pay_muxed()</code> executes a native CAP-0084 SAC transfer (emitting <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">to_muxed_id</code>) and splits payouts atomically.
            </p>
          </div>

          <div className="card-elevated rounded-[24px] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
              <Radio className="h-4 w-4" />
              Rail B · Direct Wallet Deposits
            </div>
            <h2 className="text-xl font-bold text-slate-950">
              RPC Event Watcher + Ed25519 Proof
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">
              Raw transfers to <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">W…</code> are verified via RPC <code className="font-mono text-sm text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">getEvents</code>, attested with Ed25519, and settled with replay protection.
            </p>
          </div>
        </div>

        {/* Verified On-Chain Proofs */}
        <section className="card-elevated rounded-[26px] p-7 space-y-5">
          <div className="flex items-center gap-2.5 text-lg font-bold text-slate-950">
            <Lock className="h-5 w-5 text-emerald-600" />
            Verified Testnet Transactions
          </div>
          <div className="divide-y divide-slate-100">
            {VERIFIED_PROOFS.map((item) => (
              <div
                key={item.tx}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[15px] font-bold text-slate-950">
                    {item.label}
                  </span>
                  <span className="font-mono text-[13px] font-semibold bg-slate-100 text-slate-700 px-3 py-0.5 rounded-full">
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
