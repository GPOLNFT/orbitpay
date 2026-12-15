"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  SearchCode,
  ShieldCheck,
  Sparkles,
  Split,
  XCircle,
  Zap,
} from "lucide-react";
import {
  STELLAR_CONFIG,
  explorerContractUrl,
  stroopsToDisplay,
  truncateAddress,
} from "@/lib/stellar/config";
import { fetchProtocolStats, fetchRecentLinks } from "@/lib/stellar/contract";
import type { PaymentLink, ProtocolStats } from "@/lib/stellar/types";
import { SplitFlowBar } from "@/components/SplitFlowBar";

export default function HomePage() {
  const [stats, setStats] = useState<ProtocolStats | null>(null);
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProtocolStats(), fetchRecentLinks(6)])
      .then(([s, l]) => {
        if (!active) return;
        setStats(s);
        setLinks(l);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white bg-orbit-grid">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3 py-1 text-xs font-semibold text-indigo-700 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              Stellar Protocol 30 (Bell) · CAP-0084 Muxed Contract Addresses
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-950 leading-[1.08]">
              Memo-less payment links with{" "}
              <span className="text-indigo-600">instant on-chain splits.</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              OrbitPay turns a single Soroban contract into unlimited unique{" "}
              <code className="font-mono text-sm font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                W…
              </code>{" "}
              deposit addresses. Zero extra contract deployments, zero forgotten
              memos, and atomic zero-loss revenue splits across every recipient.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-5 py-3 text-sm font-semibold shadow-sm transition-colors"
              >
                Create Payment Link
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pay/100001"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-5 py-3 text-sm font-semibold transition-colors"
              >
                <Zap className="h-4 w-4 text-emerald-600" />
                Try Live Checkout (#100001)
              </Link>
              <Link
                href="/inspector"
                className="inline-flex items-center gap-2 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-600 px-4 py-3 text-sm font-medium transition-colors"
              >
                <SearchCode className="h-4 w-4" />
                Inspect W… Address
              </Link>
            </div>
          </div>

          {/* Live Testnet Telemetry Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">
                Active W… Links Deployed
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-950">
                {loading ? "—" : stats?.totalLinks ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                0 extra contracts deployed
              </div>
            </div>

            <div className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">
                On-Chain Split Receipts
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-950">
                {loading ? "—" : stats?.totalReceipts ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Zero-loss stroop accounting
              </div>
            </div>

            <div className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">
                Direct W… Settlements (Rail B)
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-950">
                {loading ? "—" : stats?.totalDirectSettlements ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-indigo-600 font-medium">
                Ed25519 attested + replay-safe
              </div>
            </div>

            <div className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-medium text-slate-500">
                Live Testnet Contract
              </div>
              <a
                href={explorerContractUrl(STELLAR_CONFIG.contractId)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800"
              >
                {truncateAddress(STELLAR_CONFIG.contractId, 6, 5)}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <div className="mt-1.5 text-[11px] text-slate-500">
                Soroban SDK 30.0.0 · 19.8 KB
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Old Stellar Memo vs Protocol 30 CAP-0084 Comparison */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-14">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Why CAP-0084 changes Stellar payments
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            One contract ID (<span className="font-mono">C…</span>) + 64-bit
            invoice ID = up to 18.4 quintillion unique{" "}
            <span className="font-mono">W…</span> payment addresses.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-600">
              <XCircle className="h-4 w-4" />
              Before Protocol 30
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              Shared Address + Fragile Manual Memo
            </h3>
            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3.5 font-mono text-xs space-y-2 text-slate-600">
              <div>
                <span className="text-slate-400">TO:</span>{" "}
                GCLXAE…VOT6
              </div>
              <div className="flex items-center justify-between text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-200/70">
                <span>MEMO: INV-100001</span>
                <span className="text-[10px] font-sans font-semibold">
                  Forgotten = Lost Funds
                </span>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-600">
              <li>• Customers forget or mistype memos, breaking reconciliation.</li>
              <li>• Or merchants deploy a new contract per invoice (costly & slow).</li>
              <li>• Revenue splits require manual follow-up transfers.</li>
            </ul>
          </div>

          <div className="rounded-2xl border-2 border-indigo-600/25 bg-white p-6 shadow-sm relative">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              OrbitPay · Protocol 30 (CAP-0084)
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-950">
              Self-Routing W… Muxed Contract Address
            </h3>
            <div className="mt-4 code-surface rounded-xl p-3.5 font-mono text-xs space-y-2">
              <div className="text-[11px] text-slate-400">
                ENCODED W… DESTINATION (ZERO MEMO)
              </div>
              <div className="break-all text-emerald-300 leading-relaxed">
                WD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHUAAAAAAAAAMGUFD7M
              </div>
              <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200">
                  Base: CD5MQN…VCDT
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200">
                  to_muxed_id: 100001
                </span>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-slate-700">
              <li>• <strong>Dual-Rail:</strong> Atomic Web Checkout (Rail A) + Direct External W… Transfer (Rail B).</li>
              <li>• <strong>Zero-Loss Split:</strong> Remainder stroops deterministically routed — 0 dust trapped.</li>
              <li>• <strong>Immutable Receipts:</strong> Verifiable on-chain proof for every invoice & payout.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Live On-Chain Payment Links */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
              Live Testnet Payment Links
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Fetched directly from our deployed Soroban contract on Stellar Testnet. Click any card to pay or inspect.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all on-chain proof
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="card-elevated rounded-2xl p-6 h-56 animate-pulse bg-slate-100/60"
              />
            ))}
          </div>
        ) : links.length === 0 ? (
          <div className="card-elevated rounded-2xl p-10 text-center text-sm text-slate-500">
            No payment links found yet.{" "}
            <Link href="/create" className="text-indigo-600 font-semibold underline">
              Create the first one
            </Link>
            .
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {links.map((link) => (
              <Link
                key={link.muxedId}
                href={`/pay/${link.muxedId}`}
                className="card-elevated rounded-2xl p-5 hover:border-indigo-300 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                      #{link.muxedId}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        link.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : link.status === "Paid"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {link.status} ·{" "}
                      {link.mode === "ReusableLink" ? "Reusable" : "Single"}
                    </span>
                  </div>

                  <h3 className="mt-3 font-bold text-slate-950 group-hover:text-indigo-700 transition-colors line-clamp-1">
                    {link.title}
                  </h3>

                  <div className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {link.amount === "0"
                      ? "Open Amount"
                      : `${stroopsToDisplay(link.amount)} XLM`}
                  </div>

                  <div className="mt-2 font-mono text-[11px] text-slate-400 truncate">
                    {link.wAddress}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <SplitFlowBar
                    splits={link.splits}
                    amountStroops={link.amount === "0" ? null : BigInt(link.amount)}
                    compact
                  />
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>{link.paidCount} settled</span>
                    <span className="font-semibold text-indigo-600 inline-flex items-center gap-1">
                      Open Checkout <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Architecture Feature Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16 grid sm:grid-cols-3 gap-5">
        <div className="card-elevated rounded-2xl p-6">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Layers className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-slate-950">Zero-Deploy Virtual Addresses</h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Every invoice gets its own deterministic <code className="font-mono">W…</code> address derived from one audited contract instance — eliminating per-invoice deploy rent.
          </p>
        </div>

        <div className="card-elevated rounded-2xl p-6">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Split className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-slate-950">Zero-Loss Stroop Splitting</h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Basis-point routing up to 8 recipients with checked integer arithmetic and deterministic remainder allocation. Not a single stroop is ever left behind.
          </p>
        </div>

        <div className="card-elevated rounded-2xl p-6">
          <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mb-4">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-slate-950">Dual-Rail Security</h3>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            Trustless atomic web checkout via <code className="font-mono">pay_muxed</code> plus RPC <code className="font-mono">to_muxed_id</code> event attestation with on-chain Ed25519 + replay protection for external transfers.
          </p>
        </div>
      </section>
    </div>
  );
}
