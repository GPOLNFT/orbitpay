"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  Layers,
  Lock,
  Radio,
  RotateCcw,
  SearchCode,
  Split,
  Wallet,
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
    tx: "2bf15582e5a515bbfa82771b4c1e0c2cc86a553627ac5ff8369867d6cd6a7db4",
    tag: "22.2 KB WASM",
  },
  {
    label: "Contract Initialization",
    tx: "df48976c0802921bee4dcacafb84afd6cfe63e3604ee9fcce30954cbdcfc99b4",
    tag: "Admin + Attestor",
  },
  {
    label: "Rail A Atomic Checkout (Receipt #1)",
    tx: "f973371467952cf745e6be26d6dad5bc70617169d45419f605e974507d5d8cce",
    tag: "25 XLM Split 70/20/10",
  },
  {
    label: "Rail B Direct Wallet Transfer",
    tx: "896249d01d820cc7d473f5ea1d2084da096ddb961714095d7e9da77a319cdbf6",
    tag: "10 XLM Zero Memo",
  },
  {
    label: "Rail B Verified Split Settlement (Receipt #2)",
    tx: "efa82e7042fe6e7de2291ab7d3da9b3fda8f68ab919f572a9910d58c2d64acb1",
    tag: "10 XLM Split 80/20",
  },
  {
    label: "Link Cancellation (Link #100007)",
    tx: "2180350ca46a6d6d6f4b6a3b378f6b962b5b6f0dcef7224d90357bbee4502b81",
    tag: "cancel_link",
  },
  {
    label: "Direct Deposit to Cancelled Link (#100007)",
    tx: "cce52e95660e84af62e8afed3d27fcb7aa640464045f7e9de035fb91512dde79",
    tag: "2 XLM to W...",
  },
  {
    label: "Cancelled Link Deposit Refund (Link #100007)",
    tx: "c1d975983a8cacb0262c6052befa3e7c1ed2577b0ca154e0a3ddd2d34c47ff14",
    tag: "2 XLM Refunded",
  },
];

export function HowItWorksClient({
  initialStats,
}: {
  initialStats: ProtocolStats | null;
}) {
  const [stats, setStats] = useState<ProtocolStats | null>(initialStats);

  useEffect(() => {
    if (initialStats === null) {
      fetchProtocolStats()
        .then(setStats)
        .catch(() => {});
    }
  }, [initialStats]);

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
              Total Links
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats ? stats.totalLinks : "…"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Receipts
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
              {stats ? stats.totalReceipts : "…"}
            </div>
          </div>
          <div className="card-elevated rounded-[22px] p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Automated Tests
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-emerald-700">
              45 / 45
            </div>
          </div>
        </div>

        {/* Plain-Language How to Use Guide */}
        <section className="card-elevated rounded-[26px] p-7 space-y-6">
          <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                User Guide
              </div>
              <h2 className="text-xl font-bold text-slate-950">
                How to Use OrbitPay (Wallets, Splits &amp; Refunds)
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Wallet className="h-4 w-4 text-indigo-600" />
                1. Wallets: Freighter vs Free Demo Wallet
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong>Free Demo Wallet</strong> creates an instant Testnet
                wallet in your browser funded with 10,000 test XLM via Friendbot
                so anyone can test in seconds with no extension.{" "}
                <strong>Freighter</strong> connects your own Stellar browser
                wallet (switch Freighter to Testnet to test with your own keys).
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Split className="h-4 w-4 text-emerald-700" />
                2. Link Types: Reusable vs Single Invoice
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong>Reusable</strong> links stay Active after every payment
                (ideal for tip jars, retainers, or recurring links).{" "}
                <strong>Single Invoice</strong> links accept one fixed-amount
                payment and automatically close as <strong>Paid</strong> once
                settled.
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Zap className="h-4 w-4 text-indigo-600" />
                3. Two Split Modes: 1-Click vs QR / Direct Wallet
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong>1-Click Checkout (Pay Now):</strong> Sends and splits
                funds across all recipients in a single atomic transaction.{" "}
                <strong>QR / Direct Wallet:</strong> Send a CAP-0084{" "}
                <span className="font-mono">W...</span> transfer with zero memo
                from any compatible wallet, then click{" "}
                <strong>Check for Payment</strong> and{" "}
                <strong>Complete Split</strong> (or paste the TX hash in Manual
                Recovery).
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <RotateCcw className="h-4 w-4 text-emerald-700" />
                4. When Refund Deposit Works (and Why)
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Refunds are intentionally locked while a link is{" "}
                <strong>Active</strong> so a payer cannot pull back a valid
                payment before the merchant splits it. If a direct{" "}
                <span className="font-mono">W...</span> transfer is sent to a{" "}
                <strong>Cancelled</strong>, <strong>Expired</strong>, or already{" "}
                <strong>Paid (Single Invoice)</strong> link, paste its TX hash
                and click <strong>Refund Deposit</strong> to return funds to the
                original sender.
              </p>
            </div>
          </div>
        </section>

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

        {/* Visual Dual-Rail & Attestor Trust Model */}
        <section className="card-elevated rounded-[26px] p-7 space-y-6">
          <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Security Architecture
              </div>
              <h2 className="text-xl font-bold text-slate-950">
                Dual-Rail Trust Model at a Glance
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="box-inset rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-950">
                  Rail A: Atomic Checkout
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  100% Trustless
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  1. Payer signs pay_muxed
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  2. SAC transfer to W...
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  3. Instant split + Receipt
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Zero off-chain servers or attestors involved. Funds never sit in
                the contract between transactions.
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-950">
                  Rail B: Direct Wallet Transfer
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                  Ed25519 Attested
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  1. Raw transfer to W...
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  2. RPC check + Ed25519 sig
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                  3. On-chain verify + Split
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Attestor proves only the external ledger event; contract enforces
                ed25519_verify, tx_hash replay lock, LinkStillActive refund
                guard, and admin key rotation (set_attestor).
              </p>
            </div>
          </div>
        </section>

        {/* Measured Testnet Benchmark */}
        <section className="card-elevated rounded-[26px] p-7 space-y-5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Measured on Stellar Testnet
            </div>
            <h2 className="text-xl font-bold text-slate-950 mt-0.5">
              Why CAP-0084 Beats Per-Invoice Contracts &amp; Manual Splits
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-slate-600 uppercase tracking-wider text-xs">
                  <th className="py-3 pr-4 font-bold">Operation</th>
                  <th className="py-3 pr-4 font-bold">Classic / Per-Invoice</th>
                  <th className="py-3 pr-4 font-bold">OrbitPay (CAP-0084)</th>
                  <th className="py-3 font-bold">Measured Benefit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/70 text-slate-800">
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-slate-950">New Invoice Address</td>
                  <td className="py-3.5 pr-4">Deploy + init new contract (~254.15 XLM on Testnet)</td>
                  <td className="py-3.5 pr-4 font-mono">create_link (1.58 XLM, 0 deploys)</td>
                  <td className="py-3.5 font-bold text-emerald-700">99.3% lower setup cost</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-slate-950">Client Checkout (3-Way Split)</td>
                  <td className="py-3.5 pr-4">1 payment with memo + 3 manual follow-up TXs</td>
                  <td className="py-3.5 pr-4 font-mono">pay_muxed (1.55 XLM, 1 TX)</td>
                  <td className="py-3.5 font-bold text-emerald-700">1 signature, 0 memos</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-slate-950">Direct Wallet Transfer</td>
                  <td className="py-3.5 pr-4">Manual memo required</td>
                  <td className="py-3.5 pr-4 font-mono">SAC transfer to W... (0.00065 XLM)</td>
                  <td className="py-3.5 font-bold text-emerald-700">Zero memo reconciliation</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-bold text-slate-950">Link Cancel / Refund Guard</td>
                  <td className="py-3.5 pr-4">Manual support refund</td>
                  <td className="py-3.5 pr-4 font-mono">cancel_link (0.00042 XLM) / refund (0.33 XLM)</td>
                  <td className="py-3.5 font-bold text-emerald-700">Zero trapped funds</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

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

        {/* What's Next Roadmap */}
        <section className="card-elevated rounded-[26px] p-7 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200/80">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Roadmap
              </div>
              <h2 className="text-xl font-bold text-slate-950">
                What&apos;s Next for OrbitPay
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="text-sm font-bold text-slate-950">
                Stellar Mainnet Launch
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Deploy OrbitPay to Stellar Mainnet with configurable network
                settings and first-class support for USDC, EURC, and XLM SAC
                tokens alongside external contract security review.
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="text-sm font-bold text-slate-950">
                Exchange (CEX) Withdrawal Ready
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                As centralized exchanges upgrade their Stellar SDKs to validate
                Protocol 30 <span className="font-mono">W...</span> StrKeys on
                withdrawals, clients will be able to pay OrbitPay invoice links
                straight from an exchange withdrawal with zero memos.
              </p>
            </div>

            <div className="box-inset rounded-2xl p-5 space-y-2">
              <div className="text-sm font-bold text-slate-950">
                Threshold Attestor &amp; Creator Console
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Replace the single Rail B attestor key with a multi-sig
                threshold attestor set and add a creator dashboard for 1-click
                link cancellation and CSV accounting exports.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
