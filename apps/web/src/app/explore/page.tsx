"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  explorerAccountUrl,
  explorerTxUrl,
  stroopsToDisplay,
  truncateAddress,
} from "@/lib/stellar/config";
import {
  fetchProtocolStats,
  fetchRecentLinks,
  fetchRecentReceipts,
} from "@/lib/stellar/contract";
import type {
  PaymentLink,
  ProtocolStats,
  Receipt,
} from "@/lib/stellar/types";

export default function ExplorePage() {
  const [stats, setStats] = useState<ProtocolStats | null>(null);
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, l, r] = await Promise.all([
        fetchProtocolStats(),
        fetchRecentLinks(25),
        fetchRecentReceipts(25),
      ]);
      setStats(s);
      setLinks(l);
      setReceipts(r);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const linkTitleById = new Map(links.map((l) => [l.muxedId, l.title]));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5" />
            Live on Stellar Testnet
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mt-1">
            Live Payment Activity & Receipts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Every payment link and automatic revenue split shown below is live and verifiable on Stellar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
            Technical Methodology
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Simple Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-elevated rounded-2xl p-5">
          <div className="text-xs text-slate-500">Active Payment Links</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums">
            {stats?.totalLinks ?? "—"}
          </div>
        </div>
        <div className="card-elevated rounded-2xl p-5">
          <div className="text-xs text-slate-500">Completed Split Payments</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats?.totalReceipts ?? "—"}
          </div>
        </div>
        <div className="card-elevated rounded-2xl p-5">
          <div className="text-xs text-slate-500">Direct Wallet Transfers</div>
          <div className="mt-1 font-mono text-2xl font-bold text-indigo-700 tabular-nums">
            {stats?.totalDirectSettlements ?? "—"}
          </div>
        </div>
      </div>

      {/* Completed Payments */}
      <section className="card-elevated rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-950">
          Recent Completed Payments
        </h2>
        {receipts.length === 0 ? (
          <div className="text-xs text-slate-500 py-8 text-center">
            {loading ? "Loading live payments…" : "No completed payments yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Receipt</th>
                  <th className="py-2.5 pr-4 font-semibold">Payment Link</th>
                  <th className="py-2.5 pr-4 font-semibold">Method</th>
                  <th className="py-2.5 pr-4 font-semibold">Total Paid</th>
                  <th className="py-2.5 pr-4 font-semibold">Automatic Payouts</th>
                  <th className="py-2.5 font-semibold text-right">Page</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receipts.map((r) => (
                  <tr key={r.receiptId} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4 font-mono font-bold text-slate-900">
                      #{r.receiptId}
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-slate-950">
                        {linkTitleById.get(r.muxedId) || `Invoice #${r.muxedId}`}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(r.timestamp * 1000).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          r.rail === "AtomicCheckout"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.rail === "AtomicCheckout"
                          ? "1-Click Checkout"
                          : "Direct Wallet Transfer"}
                      </span>
                      {r.externalTxHash && (
                        <div className="mt-1">
                          <a
                            href={explorerTxUrl(r.externalTxHash)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                          >
                            Verify TX <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 font-mono font-bold text-slate-950 tabular-nums">
                      {stroopsToDisplay(r.totalAmount)} XLM
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        {r.payouts.map((p, idx) => (
                          <a
                            key={idx}
                            href={explorerAccountUrl(p.recipient)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[11px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200/60 hover:bg-emerald-100"
                          >
                            {truncateAddress(p.recipient, 4, 3)}: +
                            {stroopsToDisplay(p.amount)} XLM
                          </a>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={`/pay/${r.muxedId}`}
                        className="font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                      >
                        Open <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All Payment Links */}
      <section className="card-elevated rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-950">All Payment Links</h2>
          <Link
            href="/create"
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            + Create New Link
          </Link>
        </div>
        <div className="space-y-3">
          {links.map((l) => (
            <div
              key={l.muxedId}
              className="rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-200 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-950">{l.title}</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      l.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {l.status === "Active" ? "Open" : l.status} ·{" "}
                    {l.mode === "ReusableLink" ? "Reusable" : "One-Time"}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  Splits automatically between {l.splits.length} recipients ·{" "}
                  {l.paidCount} {l.paidCount === 1 ? "payment" : "payments"}{" "}
                  completed
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-slate-950">
                    {l.amount === "0"
                      ? "Any Amount"
                      : `${stroopsToDisplay(l.amount)} XLM`}
                  </div>
                </div>
                <Link
                  href={`/pay/${l.muxedId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-4 py-2 text-xs font-semibold"
                >
                  Open & Pay <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
