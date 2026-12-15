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

export function HomeClient({
  initialStats,
  initialLinks,
}: {
  initialStats: ProtocolStats | null;
  initialLinks: PaymentLink[];
}) {
  const [stats, setStats] = useState<ProtocolStats | null>(initialStats);
  const [links, setLinks] = useState<PaymentLink[]>(initialLinks);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProtocolStats(), fetchRecentLinks(6)])
      .then(([s, l]) => {
        if (!active) return;
        setStats(s);
        setLinks(l);
      })
      .catch(() => {});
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
            <div className="lg:col-span-6 space-y-7 text-left">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.08] border border-white/16 px-4 py-1.5 text-sm font-medium text-slate-100">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live on Stellar Testnet
              </div>

              <h1 className="text-[46px] sm:text-[58px] font-extrabold tracking-[-0.03em] leading-[1.06] text-white">
                One Link
                <br />
                Zero Memos
                <br />
                <span className="text-emerald-400">Instant Splits</span>
              </h1>

              <p className="text-lg text-slate-200 leading-relaxed max-w-xl">
                Send one payment link for any invoice. Your client never types a
                memo, and every payment splits across your team the instant it
                arrives.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FAF9F5] hover:bg-emerald-300 text-slate-950 px-7 py-3.5 text-[15px] font-bold shadow-[0_12px_32px_-8px_rgba(255,255,255,0.28)] transition-all"
                >
                  Create Payment Link
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/pay/100001"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] hover:bg-white/[0.15] text-white px-7 py-3.5 text-[15px] font-semibold transition-all"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  Try Live Checkout
                </Link>
              </div>

              <div className="pt-5 flex flex-wrap items-center gap-8 text-sm text-slate-200 border-t border-white/14">
                <div>
                  <span className="font-mono text-lg font-bold text-white tabular-nums mr-2">
                    {stats?.totalLinks ?? 0}
                  </span>
                  Live Payment Links
                </div>
                <div>
                  <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums mr-2">
                    {stats?.totalReceipts ?? 0}
                  </span>
                  Splits Settled
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroSplitShowcase />
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE VS AFTER */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center rounded-full bg-[#E8E5DC] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
            Why OrbitPay
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
            Built for Effortless Team Payouts
          </h2>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
            Eliminate lost memos and manual payout spreadsheets with one clean
            payment link
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="card-elevated rounded-[26px] p-8 space-y-6 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200/80">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <X className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Traditional Flow
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-slate-950">
                    Fragile Memos and Manual Splits
                  </h3>
                </div>
              </div>
            </div>

            <div className="box-inset rounded-2xl p-5 text-[15px] text-slate-800 space-y-3.5">
              <div className="flex items-center justify-between gap-4">
                <span>Client forgets the invoice memo</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 shrink-0">
                  Funds Stranded
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-stone-300/60 pt-3.5">
                <span>Team splits revenue by hand</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 shrink-0">
                  Extra Transfers
                </span>
              </div>
            </div>
          </div>

          <div className="card-elevated rounded-[26px] p-8 border-emerald-300/80 space-y-6 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-stone-200/80">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
                  <Check className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    With OrbitPay
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-slate-950">
                    Automatic Routing and Instant Payouts
                  </h3>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 p-5 text-[15px] text-emerald-950 space-y-3.5">
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium">Unique address per invoice</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-200/70 text-emerald-900 shrink-0">
                  Zero Memos
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-emerald-200/80 pt-3.5">
                <span className="font-medium">Paid in one click or QR scan</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-200/70 text-emerald-900 shrink-0">
                  Splits Instantly
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE PAYMENT LINKS */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-24">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center rounded-full bg-[#E8E5DC] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
            Live Testnet Showcase
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
            Try a Live Checkout
          </h2>
          <p className="text-base sm:text-lg text-slate-700">
            Open any live Stellar Testnet link below to test an instant split
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {links.map((link) => (
            <Link
              key={link.muxedId}
              href={`/pay/${link.muxedId}`}
              className="card-elevated rounded-[26px] p-7 hover:border-indigo-400 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 group text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-200/70">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      link.status === "Active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-200 text-slate-700"
                    }`}
                  >
                    {link.status === "Active" ? "Open" : link.status}
                  </span>
                  <span className="text-xs text-slate-600 font-semibold">
                    {link.mode === "ReusableLink" ? "Reusable" : "Single Invoice"}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold tracking-tight text-slate-950 group-hover:text-indigo-600 transition-colors line-clamp-1">
                  {link.title}
                </h3>

                <div className="mt-2 font-mono text-3xl font-bold tracking-tight text-slate-950 tabular-nums">
                  {link.amount === "0"
                    ? "Any Amount"
                    : `${stroopsToDisplay(link.amount)} XLM`}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200/70">
                <SplitFlowBar
                  splits={link.splits}
                  amountStroops={link.amount === "0" ? null : BigInt(link.amount)}
                  compact
                />
                <div className="mt-5 flex items-center justify-between text-sm font-semibold text-slate-700">
                  <span>{link.paidCount} Paid</span>
                  <span className="font-bold text-slate-950 group-hover:text-indigo-600 inline-flex items-center gap-1.5 transition-colors">
                    Pay Now <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-[#FAF9F5] hover:border-slate-950 px-6 py-2.5 text-sm font-bold text-slate-900 transition-colors"
          >
            View All Live Activity
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* METHODOLOGY CALLOUT */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 mt-24">
        <div className="obsidian-hero rounded-[28px] p-10 sm:p-12 text-white text-center space-y-6 border border-white/10">
          <div className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/15 px-4 py-1 text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
            Built on Stellar Protocol 30
          </div>
          <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white max-w-2xl mx-auto leading-tight">
            How We Eliminate Memos Using a Single Smart Contract
          </h3>
          <div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF9F5] hover:bg-emerald-300 text-slate-950 px-8 py-3.5 text-[15px] font-bold transition-colors"
            >
              Read Methodology
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
