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
    <div className="pb-8">
      {/* FLAGSHIP FROSTED OBSIDIAN HERO */}
      <section className="obsidian-hero text-white relative overflow-hidden border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-20 sm:pt-20 sm:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Editorial Pitch */}
            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/12 px-3.5 py-1.5 text-xs font-medium text-slate-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live on Stellar Testnet · Instant 1-Click Demo
              </div>

              <h1 className="text-[46px] sm:text-[60px] lg:text-[64px] font-extrabold tracking-[-0.035em] leading-[1.02] text-white">
                One link.
                <br />
                Zero memos.
                <br />
                <span className="font-editorial italic font-normal text-[54px] sm:text-[70px] lg:text-[74px] text-emerald-300 tracking-[-0.01em] leading-[0.95] inline-block mt-1">
                  Instant splits.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-lg">
                Send one clean payment link for any invoice — your client never
                types a memo, and every payout splits across your team the
                second it arrives.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-7 py-3.5 text-sm font-bold shadow-[0_12px_32px_-8px_rgba(255,255,255,0.3)] transition-all"
                >
                  Create Payment Link
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pay/100001"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] text-white px-6 py-3.5 text-sm font-semibold transition-all"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  Try Live Checkout
                </Link>
              </div>

              {/* Minimal Live Proof Counter */}
              <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-slate-400 border-t border-white/10">
                <div>
                  <span className="font-mono text-base font-bold text-white tabular-nums mr-1.5">
                    {loading ? "—" : stats?.totalLinks ?? 0}
                  </span>
                  live payment links
                </div>
                <div>
                  <span className="font-mono text-base font-bold text-emerald-300 tabular-nums mr-1.5">
                    {loading ? "—" : stats?.totalReceipts ?? 0}
                  </span>
                  instant splits settled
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

      {/* VISUAL BEFORE / AFTER — ZERO WALLS OF TEXT */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-stone-950">
            Why teams switch to{" "}
            <span className="font-editorial italic font-normal text-indigo-600 text-[38px] sm:text-[46px]">
              OrbitPay
            </span>
          </h2>
          <p className="text-sm text-stone-500 max-w-sm">
            No lost memos. No manual spreadsheets. One link handles everything.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Before */}
          <div className="rounded-[28px] border border-stone-200/90 bg-stone-100/70 p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Before
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <X className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-bold tracking-tight text-stone-900">
                Fragile memos & manual splits
              </h3>
              <div className="rounded-2xl bg-white border border-stone-200 p-4 text-sm text-stone-600 space-y-2">
                <div className="flex items-center justify-between">
                  <span>1. Client forgets memo</span>
                  <span className="text-xs font-semibold text-rose-600">Payment stranded</span>
                </div>
                <div className="flex items-center justify-between border-t border-stone-100 pt-2">
                  <span>2. You split revenue by hand</span>
                  <span className="text-xs font-semibold text-rose-600">3 extra transfers</span>
                </div>
              </div>
            </div>
          </div>

          {/* After */}
          <div className="card-elevated rounded-[28px] p-7 sm:p-8 border-emerald-200/80 flex flex-col justify-between gap-6 relative overflow-hidden">
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-44 w-44 rounded-full bg-emerald-400/15 blur-2xl" />
            <div className="flex items-center justify-between relative">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                With OrbitPay
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-3 relative">
              <h3 className="text-2xl font-bold tracking-tight text-stone-950">
                Self-routing links & instant payouts
              </h3>
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 text-sm text-emerald-950 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">1. Unique link per invoice</span>
                  <span className="text-xs font-bold text-emerald-700">0 memos ever</span>
                </div>
                <div className="flex items-center justify-between border-t border-emerald-200/60 pt-2">
                  <span className="font-medium">2. Paid in 1 click or QR</span>
                  <span className="text-xs font-bold text-emerald-700">Splits instantly</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE PAYMENT LINKS SHOWCASE */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-stone-950">
              Try a live checkout
            </h2>
            <p className="text-sm text-stone-500 mt-1.5">
              Real Stellar Testnet links. Test a 1-click split with a free demo wallet.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-900 hover:text-indigo-600 transition-colors"
          >
            All live activity
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="card-elevated rounded-[26px] p-7 h-60 animate-pulse bg-stone-100/70"
              />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {links.map((link) => (
              <Link
                key={link.muxedId}
                href={`/pay/${link.muxedId}`}
                className="card-elevated rounded-[26px] p-6 sm:p-7 hover:border-indigo-300 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        link.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {link.status === "Active" ? "Open" : link.status}
                    </span>
                    <span className="text-xs text-stone-400 font-medium">
                      {link.mode === "ReusableLink" ? "Reusable" : "One-Time"}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold tracking-tight text-stone-950 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {link.title}
                  </h3>

                  <div className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-stone-950 tabular-nums">
                    {link.amount === "0"
                      ? "Any Amount"
                      : `${stroopsToDisplay(link.amount)} XLM`}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100">
                  <SplitFlowBar
                    splits={link.splits}
                    amountStroops={link.amount === "0" ? null : BigInt(link.amount)}
                    compact
                  />
                  <div className="mt-5 flex items-center justify-between text-xs font-medium text-stone-500">
                    <span>{link.paidCount} paid</span>
                    <span className="font-bold text-stone-950 group-hover:text-indigo-600 inline-flex items-center gap-1 transition-colors">
                      Pay Now <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* SLEEK MINIMAL CTA TO METHODOLOGY FOR JUDGES */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 mt-20">
        <div className="obsidian-hero rounded-[32px] p-8 sm:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/10">
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-widest text-emerald-300">
              Under the Hood · Stellar Protocol 30
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Curious how we eliminate memos with one contract?
            </h3>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-emerald-300 text-slate-950 px-6 py-3.5 text-sm font-bold shrink-0 transition-colors"
          >
            Read Methodology
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
