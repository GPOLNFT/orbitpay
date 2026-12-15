"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Cpu,
  ExternalLink,
  Layers,
  Lock,
  Radio,
  SearchCode,
  ShieldCheck,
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
    label: "Contract Deployment (Soroban SDK 30.0.0 · 19.8 KB WASM)",
    tx: "ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea",
    detail: "Single contract instance serves unlimited invoices",
  },
  {
    label: "Rail A — Atomic W… Checkout & 3-Way Split (Receipt #1)",
    tx: "b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6",
    detail: "25 XLM → 17.5 / 5.0 / 2.5 XLM with native to_muxed_id: 100001",
  },
  {
    label: "Rail B — Raw External SAC Transfer to W… (Zero Memo)",
    tx: "8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a",
    detail: "10 XLM sent directly to W… without calling OrbitPay",
  },
  {
    label: "Rail B — Ed25519-Attested Direct Settlement (Receipt #2)",
    tx: "85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea",
    detail: "Verified on-chain via ed25519_verify + split 8.0 / 2.0 XLM",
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-indigo-600">
          Technical Methodology & Protocol 30 Architecture
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
          How OrbitPay Works Under the Hood
        </h1>
        <p className="text-base text-slate-600 max-w-3xl leading-relaxed">
          We keep the user interface as simple as Stripe — while leveraging
          Stellar Protocol 30 (&ldquo;Bell&rdquo;) primitives underneath so
          businesses never lose payments to forgotten memos or pay per-invoice
          contract deployment costs.
        </p>
      </div>

      {/* Live Contract Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-elevated rounded-2xl p-4">
          <div className="text-xs text-slate-500">Deployed Contract</div>
          <a
            href={explorerContractUrl(STELLAR_CONFIG.contractId)}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-600 hover:underline"
          >
            {truncateAddress(STELLAR_CONFIG.contractId, 6, 5)}
            <ExternalLink className="h-3 w-3" />
          </a>
          <div className="text-[11px] text-slate-400 mt-1">
            19.8 KB · Spec Shaking v2
          </div>
        </div>

        <div className="card-elevated rounded-2xl p-4">
          <div className="text-xs text-slate-500">Virtual W… Addresses</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {stats?.totalLinks ?? "—"}
          </div>
          <div className="text-[11px] text-emerald-700">
            0 extra deploys required
          </div>
        </div>

        <div className="card-elevated rounded-2xl p-4">
          <div className="text-xs text-slate-500">Settled Receipts</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {stats?.totalReceipts ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500">
            Rail A + Rail B combined
          </div>
        </div>

        <div className="card-elevated rounded-2xl p-4">
          <div className="text-xs text-slate-500">Contract Unit Tests</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700">
            14 / 14
          </div>
          <div className="text-[11px] text-slate-500">
            Soroban SDK 30.0.0
          </div>
        </div>
      </div>

      {/* Pillar 1: CAP-0084 */}
      <section className="card-elevated rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-indigo-600">
          <Layers className="h-5 w-5" />
          <h2 className="text-xl font-bold text-slate-950">
            1. Zero-Deploy Virtual Addresses via CAP-0084 (<code className="font-mono text-indigo-600">W…</code>)
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Stellar Protocol 30 introduced <strong>CAP-0084 (Muxed Contract Addresses)</strong>,
          combining a 32-byte Soroban contract ID (<code className="font-mono text-xs">C…</code>)
          with an unsigned 64-bit integer ID into a single SEP-23{" "}
          <code className="font-mono text-xs">W…</code> strkey. Each time a user
          creates an invoice on OrbitPay, the contract allocates the next{" "}
          <code className="font-mono text-xs">u64</code> ID and derives a
          dedicated <code className="font-mono text-xs">W…</code> destination
          with zero additional contract deployments.
        </p>

        <div className="code-surface rounded-2xl p-4 font-mono text-xs space-y-2">
          <div className="text-[11px] text-slate-400">
            EXAMPLE CAP-0084 ADDRESS ANATOMY (LINK #100001)
          </div>
          <div className="break-all text-emerald-300">
            WD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHUAAAAAAAAAMGUFD7M
          </div>
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200">
                32B Contract: CD5MQN…VCDT
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200">
                8B u64 ID: 100001 (0x00000000000186a1)
              </span>
            </div>
            <Link
              href="/inspector"
              className="inline-flex items-center gap-1 text-emerald-300 hover:underline font-semibold"
            >
              <SearchCode className="h-3.5 w-3.5" />
              Open Interactive W… Byte Inspector →
            </Link>
          </div>
        </div>
      </section>

      {/* Pillar 2: Dual-Rail Settlement */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5 text-slate-950">
          <Cpu className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-bold">
            2. Dual-Rail Settlement Architecture
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          In Stellar Protocol 30, a raw SAC transfer sent directly to a{" "}
          <code className="font-mono text-xs">W…</code> address emits a ledger
          event containing <code className="font-mono text-xs">{"{ amount, to_muxed_id }"}</code>{" "}
          without invoking a callback hook on the contract. OrbitPay handles
          this honestly and securely with two complementary rails:
        </p>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="card-elevated rounded-3xl p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
              <Zap className="h-3.5 w-3.5" />
              Rail A · Trustless Atomic Checkout
            </div>
            <h3 className="font-bold text-slate-950">
              Single-Transaction <code className="font-mono text-sm">pay_muxed()</code>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Used when paying directly on an OrbitPay checkout page. The
              contract validates <code className="font-mono">to_muxed.address() == self</code>{" "}
              and extracts <code className="font-mono">to_muxed.id()</code>,
              executes a genuine SAC <code className="font-mono">transfer(payer, W…, amount)</code>{" "}
              (emitting native <code className="font-mono">to_muxed_id</code>),
              and atomically distributes payouts to every recipient in the same
              transaction. Requires zero off-chain trust.
            </p>
          </div>

          <div className="card-elevated rounded-3xl p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <Radio className="h-3.5 w-3.5" />
              Rail B · External Direct W… Transfer
            </div>
            <h3 className="font-bold text-slate-950">
              RPC Watcher + <code className="font-mono text-sm">settle_direct_deposit()</code>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Used when an external wallet sends a raw SAC transfer straight to{" "}
              <code className="font-mono">W…</code> with no memo. OrbitPay&apos;s
              RPC <code className="font-mono">getEvents</code> watcher detects{" "}
              <code className="font-mono">to_muxed_id</code>, independently
              verifies the ledger TX, signs a domain-separated Ed25519
              attestation, and the contract verifies it on-chain via{" "}
              <code className="font-mono">ed25519_verify</code> with{" "}
              <code className="font-mono">deposit_tx_hash</code> replay
              protection before splitting funds.
            </p>
          </div>
        </div>
      </section>

      {/* Pillar 3: Zero-Loss Math & Security */}
      <section className="grid md:grid-cols-2 gap-5">
        <div className="card-elevated rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <Split className="h-4 w-4" />
            Zero-Loss Stroop Arithmetic
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every split rule uses basis points summing to exactly{" "}
            <code className="font-mono">10,000</code> (100.00%) with checked
            integer math. Any indivisible remainder stroops (for example,
            splitting <code className="font-mono">100</code> stroops across{" "}
            <code className="font-mono">33.34% / 33.33% / 33.33%</code>) are
            deterministically routed to the primary recipient — guaranteeing{" "}
            <strong>0 stroops ever trapped</strong> in the contract.
          </p>
        </div>

        <div className="card-elevated rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
            <Lock className="h-4 w-4" />
            Security Invariants Verified by Tests
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
            <li>• Rejects plain <code className="font-mono">C…</code> or foreign-contract <code className="font-mono">W…</code> targets.</li>
            <li>• Prevents double-payment on single-use invoices & expired links.</li>
            <li>• Prevents cross-merchant theft & replay on Rail B via <code className="font-mono">SettledTx(hash)</code> + on-chain Ed25519 verification.</li>
            <li>• Automatic TTL extensions on persistent links and receipts.</li>
          </ul>
        </div>
      </section>

      {/* Verified On-Chain Proofs Table */}
      <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Verified Stellar Testnet Proof Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every milestone below can be independently inspected on Stellar Expert.
            </p>
          </div>
          <Link
            href="/inspector"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            <SearchCode className="h-3.5 w-3.5" />
            Launch W… Inspector
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {VERIFIED_PROOFS.map((item) => (
            <div
              key={item.tx}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-xs font-bold text-slate-950">
                  {item.label}
                </div>
                <div className="text-xs text-slate-500">{item.detail}</div>
              </div>
              <a
                href={explorerTxUrl(item.tx)}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                {truncateAddress(item.tx, 8, 6)}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
