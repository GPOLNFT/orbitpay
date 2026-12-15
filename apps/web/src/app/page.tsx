"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Link2,
  Share2,
  Split,
  XCircle,
  Zap,
} from "lucide-react";
import { stroopsToDisplay } from "@/lib/stellar/config";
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
      {/* Hero — One-Sentence Clarity First */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white bg-orbit-grid">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-16 sm:pt-24 sm:pb-22">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live on Stellar Testnet · Free to try with 1 click
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-slate-950 leading-[1.06]">
              Get paid without memos.{" "}
              <span className="text-indigo-600">Split revenue automatically.</span>
            </h1>

            {/* Single-sentence human explanation */}
            <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl">
              OrbitPay turns any invoice or team payout into one shareable link —
              your client pays without ever typing a memo, and the money splits
              instantly between you, your team, or your tax vault.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-6 py-3.5 text-sm font-semibold shadow-sm transition-colors"
              >
                Create a Payment Link
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pay/100001"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 px-6 py-3.5 text-sm font-semibold transition-colors"
              >
                <Zap className="h-4 w-4 text-emerald-600" />
                Try a Live Checkout
              </Link>
            </div>

            {/* Clean, non-technical trust line */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span>
                <strong className="text-slate-900 font-semibold">
                  {loading ? "…" : stats?.totalLinks ?? 0}
                </strong>{" "}
                live payment links
              </span>
              <span>·</span>
              <span>
                <strong className="text-slate-900 font-semibold">
                  {loading ? "…" : stats?.totalReceipts ?? 0}
                </strong>{" "}
                completed split payouts
              </span>
              <span>·</span>
              <Link
                href="/how-it-works"
                className="text-indigo-600 font-semibold hover:underline"
              >
                How it works under the hood →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Simple Steps — Zero Jargon */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
            How it works in 3 simple steps
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Built for freelancers, studios, SaaS teams, and communities who want effortless payments.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="card-elevated rounded-3xl p-6 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Link2 className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Step 1
            </div>
            <h3 className="text-lg font-bold text-slate-950">
              Set your amount & split
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Enter what you are charging and how it should be shared — for
              example, 70% to your studio, 20% to your designer, and 10% to a
              tax savings wallet.
            </p>
          </div>

          <div className="card-elevated rounded-3xl p-6 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Share2 className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 2
            </div>
            <h3 className="text-lg font-bold text-slate-950">
              Share one clean link
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every invoice gets its own unique address and checkout page. Your
              client simply pays — there is no memo code to copy, remember, or
              accidentally mistype.
            </p>
          </div>

          <div className="card-elevated rounded-3xl p-6 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center">
              <Split className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Step 3
            </div>
            <h3 className="text-lg font-bold text-slate-950">
              Everyone gets paid instantly
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              The second the payment lands, OrbitPay sends each person their
              exact share automatically and generates a permanent, verifiable
              receipt.
            </p>
          </div>
        </div>
      </section>

      {/* Plain-English Problem vs Solution */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600">
              <XCircle className="h-4 w-4" />
              The Problem Today
            </div>
            <h3 className="text-xl font-bold text-slate-950">
              Forgotten memos & manual payouts
            </h3>
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200/70 p-4 text-sm text-rose-950 space-y-2">
              <p className="font-medium">
                “Send 25 XLM to my wallet and <strong>don&apos;t forget</strong>{" "}
                to put <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-rose-200">INV-42</span> in the memo field!”
              </p>
              <p className="text-xs text-rose-800">
                When clients forget the memo, payments get lost in limbo. Even
                after you get paid, you still have to manually calculate and
                send cuts to partners and tax savings.
              </p>
            </div>
          </div>

          <div className="rounded-3xl border-2 border-indigo-600/20 bg-white p-7 shadow-sm space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Solved with OrbitPay
            </div>
            <h3 className="text-xl font-bold text-slate-950">
              One link, zero memos, automatic payouts
            </h3>
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 text-sm text-emerald-950 space-y-2">
              <p className="font-medium">
                “Here&apos;s your checkout link — just click Pay.”
              </p>
              <p className="text-xs text-emerald-900">
                OrbitPay automatically knows which invoice was paid without any
                memo and routes <strong>17.5 XLM → Studio</strong>,{" "}
                <strong>5 XLM → Designer</strong>, and{" "}
                <strong>2.5 XLM → Tax Vault</strong> in one instant transaction.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Examples Users Can Try Right Now */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
              Try a live payment link
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Click any real example below to experience an instant split payment — no wallet install needed.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all activity
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="card-elevated rounded-3xl p-6 h-56 animate-pulse bg-slate-100/60"
              />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {links.map((link) => (
              <Link
                key={link.muxedId}
                href={`/pay/${link.muxedId}`}
                className="card-elevated rounded-3xl p-6 hover:border-indigo-300 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        link.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {link.status === "Active" ? "Open" : link.status}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {link.mode === "ReusableLink" ? "Reusable Link" : "Single Invoice"}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-slate-950 group-hover:text-indigo-700 transition-colors line-clamp-1">
                    {link.title}
                  </h3>

                  <div className="mt-1.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums">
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
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {link.paidCount}{" "}
                      {link.paidCount === 1 ? "payment" : "payments"} completed
                    </span>
                    <span className="font-semibold text-indigo-600 inline-flex items-center gap-1">
                      Open & Pay <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Clean Callout to Dedicated Methodology Page for Judges & Developers */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16">
        <div className="rounded-3xl bg-slate-950 text-white p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              <BookOpen className="h-4 w-4" />
              For Judges & Developers
            </div>
            <h3 className="text-xl sm:text-2xl font-bold">
              Want to see the Stellar Protocol 30 methodology under the hood?
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Read how OrbitPay uses CAP-0084 Muxed Contract Addresses (<code className="font-mono text-emerald-300">W…</code>), zero-loss stroop splitting, dual-rail settlement, and Ed25519 verification — plus inspect live on-chain addresses.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-indigo-50 text-slate-950 px-5 py-3 text-sm font-semibold shrink-0 transition-colors"
          >
            Read Technical Methodology
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
