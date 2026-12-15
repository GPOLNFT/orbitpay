"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Sparkles,
  X,
} from "lucide-react";
import { stroopsToDisplay } from "@/lib/stellar/config";
import { fetchProtocolStats, fetchRecentLinks } from "@/lib/stellar/contract";
import type { PaymentLink, ProtocolStats } from "@/lib/stellar/types";
import { SplitFlowBar } from "@/components/SplitFlowBar";
import { HeroSplitShowcase } from "@/components/HeroSplitShowcase";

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
      {/* FLAGSHIP OBSIDIAN HERO */}
      <section className="obsidian-hero text-white relative overflow-hidden border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 sm:px-8 pt-16 pb-20 sm:pt-20 sm:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Aligned Hero Column */}
            <div className="lg:col-span-6 space-y-7 text-left">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.07] border border-white/15 px-4 py-1.5 text-sm font-medium text-slate-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live on Stellar Testnet
              </div>

              <h1 className="text-[44px] sm:text-[56px] font-extrabold tracking-[-0.03em] leading-[1.06] text-white">
                One link.
                <br />
                Zero memos.
                <br />
                <span className="text-emerald-400">Instant splits.</span>
              </h1>

              <p className="text-lg text-slate-200 leading-relaxed max-w-xl">
                Send one payment link for any invoice — your client never types
                a memo, and incoming funds split across your team automatically.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-7 py-3.5 text-[15px] font-bold shadow-[0_12px_32px_-8px_rgba(255,255,255,0.3)] transition-all"
                >
                  Create Payment Link
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pay/100001"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.07] hover:bg-white/[0.14] text-white px-7 py-3.5 text-[15px] font-semibold transition-all"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  Try Live Checkout
                </Link>
              </div>

              <div className="pt-5 flex flex-wrap items-center gap-8 text-sm text-slate-300 border-t border-white/12">
                <div>
                  <span className="font-mono text-lg font-bold text-white tabular-nums mr-2">
                    {loading ? "—" : stats?.totalLinks ?? 0}
                  </span>
                  live payment links
                </div>
                <div>
                  <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums mr-2">
                    {loading ? "—" : stats?.totalReceipts ?? 0}
                  </span>
                  splits settled
                </div>
              </div>
            </div>

            {/* Right Interactive Live Split Visualizer */}
            <div className="lg:col-span-6">
              <HeroSplitShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE VS AFTER — STRICT LEFT-ALIGNED SWISS GRID */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-20">
        <div className="mb-8 text-left space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
            Why teams switch to OrbitPay
          </h2>
          <p className="text-base text-slate-600 max-w-2xl">
            Eliminate lost memos and manual payout spreadsheets with one shareable link.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-[24px] border border-slate-200 bg-white p-7 sm:p-8 space-y-5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Before
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <X className="h-4 w-4" />
              </span>
            </div>

            <h3 className="text-2xl font-bold tracking-tight text-slate-950">
              Fragile memos & manual splits
            </h3>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-[15px] text-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span>1. Client forgets invoice memo</span>
                <span className="text-sm font-bold text-rose-600 shrink-0">
                  Funds stranded
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-3">
                <span>2. Team splits revenue manually</span>
                <span className="text-sm font-bold text-rose-600 shrink-0">
                  Extra transfers
                </span>
              </div>
            </div>
          </div>

          <div className="card-elevated rounded-[24px] p-7 sm:p-8 border-emerald-200 space-y-5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-emerald-700">
                With OrbitPay
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-4 w-4" />
              </span>
            </div>

            <h3 className="text-2xl font-bold tracking-tight text-slate-950">
              Self-routing links & instant payouts
            </h3>

            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 text-[15px] text-emerald-950 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">1. Unique link per invoice</span>
                <span className="text-sm font-bold text-emerald-700 shrink-0">
                  0 memos ever
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-emerald-200/80 pt-3">
                <span className="font-medium">2. Paid in 1 click or QR</span>
                <span className="text-sm font-bold text-emerald-700 shrink-0">
                  Splits instantly
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE PAYMENT LINKS */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 text-left">
          <div className="space-y-1.5">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
              Try a live checkout
            </h2>
            <p className="text-base text-slate-600">
              Click any live Stellar Testnet link below to test an instant split.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-[15px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors shrink-0"
          >
            View all activity
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="card-elevated rounded-[24px] p-7 h-64 animate-pulse bg-slate-100"
              />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {links.map((link) => (
              <Link
                key={link.muxedId}
                href={`/pay/${link.muxedId}`}
                className="card-elevated rounded-[24px] p-7 hover:border-indigo-300 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 group text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13px] font-bold px-3 py-0.5 rounded-full ${
                        link.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {link.status === "Active" ? "Open" : link.status}
                    </span>
                    <span className="text-[13px] text-slate-500 font-medium">
                      {link.mode === "ReusableLink" ? "Reusable" : "One-Time"}
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold tracking-tight text-slate-950 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {link.title}
                  </h3>

                  <div className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
                    {link.amount === "0"
                      ? "Any Amount"
                      : `${stroopsToDisplay(link.amount)} XLM`}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <SplitFlowBar
                    splits={link.splits}
                    amountStroops={link.amount === "0" ? null : BigInt(link.amount)}
                    compact
                  />
                  <div className="mt-5 flex items-center justify-between text-sm font-medium text-slate-600">
                    <span>{link.paidCount} paid</span>
                    <span className="font-bold text-slate-950 group-hover:text-indigo-600 inline-flex items-center gap-1.5 transition-colors">
                      Pay Now <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* METHODOLOGY CALLOUT */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-20">
        <div className="obsidian-hero rounded-[28px] p-8 sm:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/10 text-left">
          <div className="space-y-2">
            <div className="text-sm font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Under the Hood · Stellar Protocol 30
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              How do we eliminate memos using a single smart contract?
            </h3>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-7 py-3.5 text-[15px] font-bold shrink-0 transition-colors"
          >
            Read Methodology
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
