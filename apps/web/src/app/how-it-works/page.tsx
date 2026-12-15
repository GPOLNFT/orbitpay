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
    <div className="pb-12">
      {/* Sleek Obsidian Technical Header */}
      <div className="obsidian-hero text-white py-14 border-b border-white/10">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-300">
              Methodology · Stellar Protocol 30 (Bell)
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-tight">
              Simple on the surface.{" "}
              <span className="font-editorial italic font-normal text-emerald-300">
                CAP-0084
              </span>{" "}
              at the core.
            </h1>
          </div>
          <Link
            href="/inspector"
            className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-5 py-3 text-xs font-bold shrink-0 transition-colors"
          >
            <SearchCode className="h-4 w-4" />
            Open W… Byte Inspector
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 mt-10 space-y-8">
        {/* Compact Telemetry Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-elevated rounded-[22px] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Contract
            </div>
            <a
              href={explorerContractUrl(STELLAR_CONFIG.contractId)}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-600 hover:underline"
            >
              {truncateAddress(STELLAR_CONFIG.contractId, 6, 5)}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="card-elevated rounded-[22px] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              W… Links
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-stone-950 tabular-nums">
              {stats?.totalLinks ?? "—"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Receipts
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-stone-950 tabular-nums">
              {stats?.totalReceipts ?? "—"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Rust Tests
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-700">
              14 / 14
            </div>
          </div>
        </div>

        {/* 4 Concise Visual Pillars (Zero Prose Bloat) */}
        <div className="grid md:grid-cols-2 gap-5">
          <div className="card-elevated rounded-[26px] p-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Layers className="h-4 w-4" />
              CAP-0084 Virtual Addresses
            </div>
            <h2 className="text-lg font-bold text-stone-950">
              1 Contract = 2⁶⁴ Unique W… Addresses
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Every invoice gets a deterministic <code className="font-mono text-xs">u64</code> ID encoded into a SEP-23 <code className="font-mono text-xs">W…</code> address — zero extra contract deployments.
            </p>
          </div>

          <div className="card-elevated rounded-[26px] p-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Split className="h-4 w-4" />
              Zero-Loss Stroop Math
            </div>
            <h2 className="text-lg font-bold text-stone-950">
              0 Stroops Ever Trapped
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Basis-point splits sum to <code className="font-mono text-xs">10,000</code>. Indivisible remainder stroops route deterministically to the primary recipient.
            </p>
          </div>

          <div className="card-elevated rounded-[26px] p-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Zap className="h-4 w-4" />
              Rail A · Atomic Checkout
            </div>
            <h2 className="text-lg font-bold text-stone-950">
              Trustless Single-TX Settlement
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              <code className="font-mono text-xs">pay_muxed()</code> executes a native CAP-0084 SAC transfer (emitting <code className="font-mono text-xs">to_muxed_id</code>) and splits payouts atomically.
            </p>
          </div>

          <div className="card-elevated rounded-[26px] p-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Radio className="h-4 w-4" />
              Rail B · Direct Wallet Deposits
            </div>
            <h2 className="text-lg font-bold text-stone-950">
              RPC Event Watcher + Ed25519 Proof
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Raw transfers to <code className="font-mono text-xs">W…</code> are verified via RPC <code className="font-mono text-xs">getEvents</code>, attested with Ed25519, and settled with <code className="font-mono text-xs">tx_hash</code> replay protection.
            </p>
          </div>
        </div>

        {/* Verified On-Chain Proofs */}
        <section className="card-elevated rounded-[28px] p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-950">
            <Lock className="h-4 w-4 text-emerald-600" />
            Verified Testnet Transactions
          </div>
          <div className="divide-y divide-stone-100">
            {VERIFIED_PROOFS.map((item) => (
              <div
                key={item.tx}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold text-stone-950">
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                    {item.tag}
                  </span>
                </div>
                <a
                  href={explorerTxUrl(item.tx)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  {truncateAddress(item.tx, 8, 6)}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
